export const DANGER_MS = 5000;

export function timerState(remainingMs) {
  const safeRemaining = Math.max(0, remainingMs);
  return {
    remainingMs: safeRemaining,
    remainingSec: Math.ceil(safeRemaining / 1000),
    danger: safeRemaining <= DANGER_MS,
  };
}

export function answerOnTick({ elapsedMs, durationMs }) {
  if (elapsedMs >= durationMs) {
    return { submit: true, opcion: "" };
  }
  return { submit: false, opcion: "" };
}

export function createQuizTimer({ durationMs, onSubmit }) {
  let elapsedMs = 0;
  let submitted = false;
  return {
    remainingMs() {
      return Math.max(0, durationMs - elapsedMs);
    },
    advance(nextElapsedMs) {
      elapsedMs = nextElapsedMs;
      const decision = answerOnTick({ elapsedMs, durationMs });
      if (decision.submit && !submitted) {
        submitted = true;
        onSubmit(decision.opcion);
      }
      if (submitted) {
        return { submit: true, opcion: "" };
      }
      return decision;
    },
  };
}
