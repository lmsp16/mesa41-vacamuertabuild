import { randomUUID } from "node:crypto";
import { LLM_TIMEOUT_MS } from "./constants.js";
import { cannedFeedback, withDeadline } from "./deadline.js";
import { httpError } from "./http.js";
import { gradeAnswer, pickApprovedQuestions, presentResult, toClientQuestion, withShuffledOptions } from "./quiz.js";
import { buildFeedbackInput, scoreQuiz, trafficLight } from "./scoring.js";

async function finishSession({ session, content, store }) {
  const task = content.tasks.find((item) => item.id === session.tareaId);
  if (!task) {
    throw httpError(404, "Tarea no encontrada.");
  }
  const items = session.questions.map((question) => {
    const answer = session.answers.find((item) => item.preguntaId === question.id);
    return {
      riesgoId: question.riesgoId,
      correcta: answer ? answer.correcta : false,
      critica: question.critica === true,
      fuenteAts: question.fuenteAts,
    };
  });
  const scored = scoreQuiz(items);
  const semaforo = trafficLight(items);
  const porRiesgo = scored.porRiesgo.map((row) => ({
    riesgoId: row.riesgoId,
    aciertos: row.aciertos,
    total: row.total,
    fallado: row.fallado,
    fuentes: items
      .filter((item) => item.riesgoId === row.riesgoId && item.correcta === false && item.fuenteAts)
      .map((item) => item.fuenteAts),
  }));
  const result = {
    quizId: session.quizId,
    operario: session.operario,
    contratista: session.contratista,
    tareaId: session.tareaId,
    puntaje: scored.porcentaje,
    semaforo,
    porRiesgo,
    feedback: null,
    feedbackError: null,
    creado: new Date().toISOString(),
  };
  await store.saveResult(result);
  return result;
}

export function resolveIdentity(operarios, operario, contratista) {
  const match = operarios.find((item) => item.legajo === operario);
  if (!match) {
    return { operario, contratista };
  }
  return { operario: match.legajo, contratista: match.contratista };
}

async function loadStoredResult(store, quizId) {
  const saved = await store.readResults();
  return saved.find((item) => item.quizId === quizId) ?? null;
}

export function createQuizService({ content, llm, store, questionMs, random }) {
  const feedbackJobs = new Map();

  async function writeFeedback(quizId) {
    const session = store.getSession(quizId);
    if (session && !session.result) {
      throw httpError(409, "El quiz todavía no está completo.");
    }
    const result = session?.result ?? (await loadStoredResult(store, quizId));
    if (!result) {
      throw httpError(404, "Quiz no encontrado.");
    }
    if (result.feedback) {
      return { texto: result.feedback };
    }
    const presented = presentResult(result, content.tasks);
    const input = buildFeedbackInput({
      tarea: presented.tareaTitulo,
      puntaje: presented.puntaje,
      semaforo: presented.semaforo,
      riesgosFallados: presented.riesgosARevisar.map((row) => row.nombre),
    });
    let texto = cannedFeedback(result.semaforo);
    if (llm) {
      try {
        texto = await withDeadline(llm.writeFeedback(input), LLM_TIMEOUT_MS);
      } catch {
        texto = cannedFeedback(result.semaforo);
      }
    }
    result.feedback = texto;
    result.feedbackError = null;
    await store.updateResult(quizId, { feedback: texto, feedbackError: null });
    return { texto };
  }

  return {
    async start({ operario, contratista, tareaId }) {
      const task = content.tasks.find((item) => item.id === tareaId) ?? null;
      const bank = content.bank.get(tareaId);
      if (!task || !bank) {
        throw httpError(404, "Tarea no encontrada.");
      }
      const identity = resolveIdentity(content.operarios, operario, contratista);
      const picked = pickApprovedQuestions(bank, random);
      if (picked.length < 2) {
        throw httpError(500, "No hay preguntas aprobadas para esta tarea.");
      }
      const questions = picked.map((question) => withShuffledOptions(question, random));
      const quizId = randomUUID();
      store.putSession({
        quizId,
        operario: identity.operario,
        contratista: identity.contratista,
        tareaId,
        questions,
        answers: [],
        result: null,
      });
      return {
        quizId,
        questions: questions.map((question) => toClientQuestion(question)),
      };
    },
    async answer({ quizId, preguntaId, opcion, ms }) {
      const session = store.getSession(quizId);
      if (!session) {
        throw httpError(404, "Quiz no encontrado.");
      }
      if (session.result) {
        throw httpError(409, "Ese quiz ya está cerrado.");
      }
      const question = session.questions.find((item) => item.id === preguntaId) ?? null;
      if (!question) {
        throw httpError(404, "Pregunta no encontrada.");
      }
      if (session.answers.some((item) => item.preguntaId === preguntaId)) {
        throw httpError(409, "Esa pregunta ya fue respondida.");
      }
      const graded = gradeAnswer({ question, opcion, ms, questionMs });
      session.answers.push({
        preguntaId,
        opcion,
        ms,
        correcta: graded.correcta,
      });
      const completa = session.answers.length === session.questions.length;
      if (completa) {
        session.result = await finishSession({ session, content, store });
      }
      return {
        correcta: graded.correcta,
        explicacion: graded.explicacion,
        opcionCorrectaId: graded.opcionCorrectaId,
        completa,
        puntaje: completa ? session.result.puntaje : null,
        semaforo: completa ? session.result.semaforo : null,
      };
    },
    async result(quizId) {
      const session = store.getSession(quizId);
      if (session?.result) {
        return presentResult(session.result, content.tasks);
      }
      if (session) {
        throw httpError(409, "El quiz todavía no está completo.");
      }
      const saved = await store.readResults();
      const found = saved.find((item) => item.quizId === quizId) ?? null;
      if (!found) {
        throw httpError(404, "Quiz no encontrado.");
      }
      return presentResult(found, content.tasks);
    },
    async feedback(quizId) {
      const existing = feedbackJobs.get(quizId);
      if (existing) {
        return existing;
      }
      const job = writeFeedback(quizId).finally(() => {
        feedbackJobs.delete(quizId);
      });
      feedbackJobs.set(quizId, job);
      return job;
    },
  };
}
