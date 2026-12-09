async function readBody(response) {
  try {
    return await response.json();
  } catch {
    throw new Error("Respuesta inválida del servidor.");
  }
}

export async function apiGet(path) {
  const response = await fetch(path, { cache: "no-store" });
  const body = await readBody(response);
  if (!response.ok) {
    throw new Error(body.error ?? "No se pudo completar la acción.");
  }
  return body;
}

export async function apiPatch(path, payload) {
  const response = await fetch(path, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await readBody(response);
  if (!response.ok) {
    throw new Error(body.error ?? "No se pudo completar la acción.");
  }
  return body;
}

export async function apiPost(path, payload) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await readBody(response);
  if (!response.ok) {
    throw new Error(body.error ?? "No se pudo completar la acción.");
  }
  return body;
}

const inflight = new Map();

export function clearPendingQuizzes() {
  inflight.clear();
}

export function startQuiz(body) {
  const key = JSON.stringify(body);
  const existing = inflight.get(key);
  if (existing) {
    return existing;
  }
  const promise = apiPost("/api/quiz", body).finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
