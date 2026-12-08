// 80 belongs to green (>= 80). Yellow is 60 inclusive up to, but not including, 80.
export function trafficLight({ porcentaje, riesgos }) {
  const failedCritical = riesgos.some((riesgo) => riesgo.criticidad === "alta" && riesgo.fallado);
  if (porcentaje < 60 || failedCritical) {
    return "rojo";
  }
  if (porcentaje >= 80) {
    return "verde";
  }
  return "amarillo";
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
