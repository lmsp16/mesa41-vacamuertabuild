import { randomUUID } from "node:crypto";
import { httpError } from "./http.js";
import { cloneQuestion, gradeAnswer, presentResult, toClientQuestion, withShuffledOptions } from "./quiz.js";
import { buildFeedbackInput, scoreQuiz, trafficLight } from "./scoring.js";

async function finishSession({ session, content, llm, store }) {
  const task = content.tasks.find((item) => item.id === session.tareaId);
  if (!task) {
    throw httpError(404, "Tarea no encontrada.");
  }
  const items = session.questions.map((question) => {
    const answer = session.answers.find((item) => item.preguntaId === question.id);
    return {
      riesgoId: question.riesgoId,
      correcta: answer ? answer.correcta : false,
    };
  });
  const scored = scoreQuiz(items);
  const detailed = scored.porRiesgo.map((row) => {
    const riesgo = task.riesgos.find((item) => item.id === row.riesgoId);
    return {
      riesgoId: row.riesgoId,
      aciertos: row.aciertos,
      total: row.total,
      fallado: row.fallado,
      nombre: riesgo ? riesgo.nombre : row.riesgoId,
      criticidad: riesgo ? riesgo.criticidad : "baja",
    };
  });
  const semaforo = trafficLight({
    porcentaje: scored.porcentaje,
    riesgos: detailed.map((row) => ({ criticidad: row.criticidad, fallado: row.fallado })),
  });
  const input = buildFeedbackInput({
    tarea: task.titulo,
    puntaje: scored.porcentaje,
    semaforo,
    riesgosFallados: detailed.filter((row) => row.fallado).map((row) => row.nombre),
  });
  let feedback = null;
  let feedbackError = null;
  if (llm) {
    try {
      feedback = await llm.writeFeedback(input);
    } catch {
      feedbackError = "No se pudo redactar el feedback.";
    }
  } else {
    feedback = "El texto de la IA aparece cuando el modelo responde.";
  }
  const result = {
    quizId: session.quizId,
    operario: session.operario,
    contratista: session.contratista,
    tareaId: session.tareaId,
    puntaje: scored.porcentaje,
    semaforo,
    porRiesgo: detailed.map((row) => ({
      riesgoId: row.riesgoId,
      aciertos: row.aciertos,
      total: row.total,
      fallado: row.fallado,
    })),
    feedback,
    feedbackError,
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

export function createQuizService({ content, llm, store, questionMs, random }) {
  return {
    async start({ operario, contratista, tareaId }) {
      const task = content.tasks.find((item) => item.id === tareaId) ?? null;
      const bank = content.bank.get(tareaId);
      if (!task || !bank) {
        throw httpError(404, "Tarea no encontrada.");
      }
      const identity = resolveIdentity(content.operarios, operario, contratista);
      const pack = llm
        ? await llm.generateQuestions(task, bank)
        : {
            questions: bank.map((question) => cloneQuestion(question)),
            source: "bank",
            validated: true,
            latencyMs: 0,
            errorName: null,
          };
      if (pack.questions.length === 0) {
        throw httpError(500, "No hay preguntas para esta tarea.");
      }
      const questions = pack.questions.map((question) => withShuffledOptions(question, random));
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
        session.result = await finishSession({ session, content, llm, store });
      }
      return {
        correcta: graded.correcta,
        explicacion: graded.explicacion,
        opcionCorrectaId: graded.opcionCorrectaId,
        completa,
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
  };
}
