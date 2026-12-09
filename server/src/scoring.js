// Rojo: falló alguna pregunta crítica. Amarillo: falló solo preguntas normales. Verde: todas bien.
export function trafficLight(items) {
  let missedCritica = false;
  let missedNormal = false;
  for (const item of items) {
    if (item.correcta === true) {
      continue;
    }
    if (item.critica === true) {
      missedCritica = true;
    } else {
      missedNormal = true;
    }
  }
  if (missedCritica) {
    return "rojo";
  }
  if (missedNormal) {
    return "amarillo";
  }
  return "verde";
}

export function scoreQuiz(items) {
  if (items.length === 0) {
    throw new Error("scoreQuiz requires questions.");
  }
  let correct = 0;
  const byRisk = new Map();
  for (const item of items) {
    if (item.correcta) {
      correct += 1;
    }
    const current = byRisk.get(item.riesgoId) ?? { riesgoId: item.riesgoId, aciertos: 0, total: 0 };
    current.total += 1;
    if (item.correcta) {
      current.aciertos += 1;
    }
    byRisk.set(item.riesgoId, current);
  }
  const porRiesgo = [...byRisk.values()].map((row) => ({
    riesgoId: row.riesgoId,
    aciertos: row.aciertos,
    total: row.total,
    fallado: row.aciertos < row.total,
  }));
  return {
    porcentaje: Math.round((correct / items.length) * 100),
    porRiesgo,
  };
}

export function buildFeedbackInput({ tarea, puntaje, semaforo, riesgosFallados }) {
  return {
    tarea,
    puntaje,
    semaforo,
    riesgosFallados,
  };
}
