import { ANSWER_MARGIN_MS } from "./constants.js";

export function isAnswerLate(ms, questionMs) {
  return ms > questionMs + ANSWER_MARGIN_MS;
}

export function shuffle(items, random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = current;
  }
  return copy;
}

export function cloneQuestion(question) {
  return {
    id: question.id,
    riesgoId: question.riesgoId,
    prompt: question.prompt,
    explicacion: question.explicacion,
    opciones: question.opciones.map((opcion) => ({
      id: opcion.id,
      texto: opcion.texto,
      correcta: opcion.correcta,
    })),
    status: question.status,
    critica: question.critica === true,
    fuenteAts: typeof question.fuenteAts === "string" ? question.fuenteAts : "",
  };
}

export function pickApprovedQuestions(questions, random) {
  const approved = questions.filter((question) => question.status === "approved");
  if (approved.length < 2) {
    return [];
  }
  const count = Math.min(3, approved.length);
  const criticas = approved.filter((question) => question.critica === true);
  const picked = [];
  if (criticas.length > 0) {
    const index = Math.floor(random() * criticas.length);
    picked.push(criticas[index]);
  }
  const rest = shuffle(
    approved.filter((question) => picked.every((item) => item.id !== question.id)),
    random,
  );
  for (const question of rest) {
    if (picked.length === count) {
      break;
    }
    picked.push(question);
  }
  return shuffle(picked, random);
}

export function withShuffledOptions(question, random) {
  const cloned = cloneQuestion(question);
  return {
    ...cloned,
    opciones: shuffle(cloned.opciones, random),
  };
}

export function toClientQuestion(question) {
  return {
    id: question.id,
    riesgoId: question.riesgoId,
    prompt: question.prompt,
    opciones: question.opciones.map((opcion) => ({
      id: opcion.id,
      texto: opcion.texto,
    })),
  };
}

export function gradeAnswer({ question, opcion, ms, questionMs }) {
  const correctOption = question.opciones.find((item) => item.correcta === true);
  if (!correctOption) {
    throw new Error("La pregunta no tiene una opción correcta.");
  }
  const choseCorrect = question.opciones.some((item) => item.id === opcion && item.correcta === true);
  const correcta = opcion !== "" && !isAnswerLate(ms, questionMs) && choseCorrect;
  return {
    correcta,
    explicacion: question.explicacion,
    opcionCorrectaId: correctOption.id,
  };
}

export function presentResult(result, tasks) {
  const task = tasks.find((item) => item.id === result.tareaId) ?? null;
  const porRiesgo = result.porRiesgo.map((row) => {
    const riesgo = task ? task.riesgos.find((item) => item.id === row.riesgoId) ?? null : null;
    return {
      riesgoId: row.riesgoId,
      aciertos: row.aciertos,
      total: row.total,
      fallado: row.fallado,
      nombre: riesgo ? riesgo.nombre : row.riesgoId,
      criticidad: riesgo ? riesgo.criticidad : "baja",
      recurso: riesgo ? riesgo.recurso : null,
      fuentes: Array.isArray(row.fuentes) ? row.fuentes : [],
    };
  });
  return {
    quizId: result.quizId,
    operario: result.operario,
    contratista: result.contratista,
    tareaId: result.tareaId,
    tareaTitulo: task ? task.titulo : result.tareaId,
    puntaje: result.puntaje,
    semaforo: result.semaforo,
    porRiesgo,
    riesgosARevisar: porRiesgo.filter((row) => row.fallado),
    feedback: result.feedback,
    feedbackError: result.feedbackError,
    creado: result.creado,
  };
}
