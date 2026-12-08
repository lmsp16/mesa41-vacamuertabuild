import { DEFAULT_QUESTION_MS } from "./constants.js";

export function readQuestionMs(env) {
  const raw = env.QUESTION_MS;
  if (raw === undefined || raw === "") {
    return DEFAULT_QUESTION_MS;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1000) {
    throw new Error("QUESTION_MS must be an integer number of milliseconds >= 1000.");
  }
  return value;
}

export function readDemoConfig(env) {
  return {
    operario: typeof env.DEMO_OPERARIO === "string" ? env.DEMO_OPERARIO : "",
    contratista: typeof env.DEMO_CONTRATISTA === "string" ? env.DEMO_CONTRATISTA : "",
    tareaId: typeof env.DEMO_TAREA_ID === "string" ? env.DEMO_TAREA_ID : "",
  };
}

export function readLlmConfig(env) {
  const baseURL = env.LLM_BASE_URL;
  const model = env.LLM_MODEL;
  const apiKey = env.LLM_API_KEY;
  if (!baseURL || !model || !apiKey) {
    throw new Error("LLM_BASE_URL, LLM_MODEL and LLM_API_KEY are required.");
  }
  return { baseURL, model, apiKey };
}
