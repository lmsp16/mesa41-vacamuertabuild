export function withDeadline(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error("timeout");
      error.name = "TimeoutError";
      reject(error);
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export const CANNED_FEEDBACK = {
  verde: "Bien. Las respuestas cerraron, incluidas las críticas. Seguí con la misma atención en la tarea.",
  amarillo: "Las preguntas críticas salieron bien. Repasá con la cuadrilla lo que fallaste antes de empezar.",
  rojo: "Hay una pregunta crítica para repasar con el supervisor. La app recomienda y no bloquea el trabajo.",
};

export const CANNED_INSIGHTS =
  "No llegó el texto de la IA. Mirá los promedios y quién está en rojo para decidir a quién capacitar primero.";

export function cannedFeedback(semaforo) {
  if (semaforo === "verde" || semaforo === "amarillo" || semaforo === "rojo") {
    return CANNED_FEEDBACK[semaforo];
  }
  return CANNED_FEEDBACK.amarillo;
}
