import OpenAI from "openai";
import { DRAFT_TIMEOUT_MS, LLM_TIMEOUT_MS, MAX_QUIZ_QUESTIONS, MIN_BANK_QUESTIONS } from "./constants.js";
import { cloneQuestion } from "./quiz.js";
import { draftQuestionSchema, feedbackTextSchema, generatedBatchSchema } from "./schemas.js";
import { readLlmConfig } from "./config.js";

export { readLlmConfig };

export function createLlmClient({ baseURL, apiKey }) {
  return new OpenAI({
    baseURL,
    apiKey,
    timeout: LLM_TIMEOUT_MS,
    maxRetries: 0,
  });
}

export function questionPlan(ats) {
  const alta = ats.riesgos.filter((riesgo) => riesgo.criticidad === "alta").map((riesgo) => riesgo.id);
  const otros = ats.riesgos.filter((riesgo) => riesgo.criticidad !== "alta").map((riesgo) => riesgo.id);
  const plan = [];
  for (const id of alta) {
    plan.push(id);
    if (plan.length === 4) {
      return plan;
    }
  }
  for (const id of alta) {
    plan.push(id);
    if (plan.length === 4) {
      return plan;
    }
  }
  for (const id of otros) {
    plan.push(id);
    if (plan.length === 4) {
      return plan;
    }
  }
  return plan;
}

export function parseJsonObject(text) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start === -1 || end <= start) {
      const error = new Error("LLM response is not JSON");
      error.name = "LlmJsonError";
      throw error;
    }
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      const error = new Error("LLM response is not JSON");
      error.name = "LlmJsonError";
      throw error;
    }
  }
}

function messageText(response) {
  const content = response?.choices?.[0]?.message?.content;
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part?.text === "string" ? part.text : "")).join("");
  }
  return "";
}

function countPlan(plan) {
  const counts = [];
  for (const id of plan) {
    const found = counts.find((item) => item.id === id);
    if (found) {
      found.count += 1;
    } else {
      counts.push({ id, count: 1 });
    }
  }
  return counts.map((item) => `${item.id}: ${item.count}`).join(", ");
}

function questionsPrompt(ats) {
  const plan = questionPlan(ats);
  const riesgos = ats.riesgos
    .map(
      (riesgo) =>
        `- ${riesgo.id} | ${riesgo.nombre} | criticidad ${riesgo.criticidad} | ${riesgo.descripcion} | controles: ${riesgo.controles.join("; ")}`,
    )
    .join("\n");
  return `Sos instructor de HSE en un yacimiento de la cuenca neuquina. Armá preguntas para el ATS "${ats.titulo}".

Riesgos, y solo estos riesgoId:
${riesgos}

Cantidad de preguntas por riesgoId: ${countPlan(plan)}.
Los riesgos de criticidad alta llevan más preguntas que los de criticidad media o baja.

Devolvé solo un objeto JSON con la clave "preguntas".
Cada pregunta tiene riesgoId, prompt, explicacion y opciones (entre 2 y 4).
Cada opción tiene id (a, b, c o d), texto y correcta (boolean).
Exactamente una opción correcta, y tiene que ser la única defendible. Las otras son errores claros de campo, no alternativas que también podrían ser válidas.
No uses distancias, tiempos ni porcentajes que no estén escritos en el ATS.
Español rioplatense, frases cortas, jerga de locación.
No incluyas puntajes.`;
}

function feedbackPrompt(input) {
  const riesgos = input.riesgosFallados.length > 0 ? input.riesgosFallados.join(", ") : "ninguno";
  return `Escribí un solo párrafo en español, tono positivo, como un compañero de cuadrilla. Máximo 70 palabras.
Tarea: ${input.tarea}. Puntaje: ${input.puntaje}. Semáforo: ${input.semaforo}. Riesgos a repasar: ${riesgos}.
No inventes otras cifras. No digas que la persona no puede trabajar: la app recomienda y no bloquea.
Devolvé JSON {"texto":"..."}.`;
}

function insightsPrompt(payload) {
  return `Redactá una recomendación de capacitación en español, máximo 120 palabras, para el supervisor de la contratista.
Usá únicamente las cifras de este JSON. No inventes otros números ni otros operarios.
${JSON.stringify(payload)}
Devolvé JSON {"texto":"..."}.`;
}

function draftPrompt(ats, count) {
  const lineas = [];
  for (const paso of ats.pasos) {
    lineas.push(`paso | ${paso}`);
  }
  for (const riesgo of ats.riesgos) {
    lineas.push(`riesgo ${riesgo.id} | ${riesgo.criticidad} | ${riesgo.descripcion}`);
    for (const control of riesgo.controles) {
      lineas.push(`control ${riesgo.id} | ${control}`);
    }
  }
  return `Sos instructor de HSE en un yacimiento de la cuenca neuquina. Armá ${count} preguntas de opción múltiple para el ATS "${ats.titulo}".

Líneas del ATS. fuenteAts tiene que ser una copia textual de una de estas líneas (un paso, un control o la descripción de un riesgo), sin resumirla:
${lineas.join("\n")}

Usá solo estos riesgoId: ${ats.riesgos.map((riesgo) => riesgo.id).join(", ")}.
Si la línea es de un riesgo de criticidad alta, critica es true. Si no, false.

Devolvé solo un objeto JSON con la clave "preguntas".
Cada pregunta tiene riesgoId, enunciado, explicacion, critica, fuenteAts y opciones (entre 2 y 4).
Cada opción tiene id (a, b, c o d), texto y correcta (boolean).
Exactamente una opción correcta, y tiene que ser la única defendible. Las otras son errores claros de campo.
No uses distancias, tiempos ni porcentajes que no estén escritos en el ATS.
Español rioplatense, frases cortas, jerga de locación.
No incluyas puntajes ni el estado de la pregunta.`;
}

async function complete(client, model, prompt, maxTokens, timeoutMs) {
  const response = await client.post("/chat/completions", {
    body: {
      model,
      messages: [
        { role: "system", content: "Respondé únicamente con un objeto JSON." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      chat_template_kwargs: { enable_thinking: false },
      temperature: 0.4,
      max_tokens: maxTokens,
    },
    timeout: timeoutMs,
  });
  const text = messageText(response);
  if (text.trim() === "") {
    const error = new Error("Empty LLM content");
    error.name = "LlmContentError";
    throw error;
  }
  return parseJsonObject(text);
}

function assignIds(questions) {
  return questions.map((question, index) =>
    cloneQuestion({
      id: `gen-${question.riesgoId}-${index + 1}`,
      riesgoId: question.riesgoId,
      prompt: question.prompt,
      explicacion: question.explicacion,
      opciones: question.opciones,
    }),
  );
}

export function mixWithBank(generated, bank, minBank, maxQuiz) {
  const picked = bank.slice(0, minBank).map((question) => cloneQuestion(question));
  const pickedIds = new Set(picked.map((question) => question.id));
  const rest = generated
    .filter((question) => !pickedIds.has(question.id))
    .map((question) => cloneQuestion(question));
  return [...picked, ...rest].slice(0, maxQuiz);
}

async function requestQuestions(client, model, ats) {
  const json = await complete(client, model, questionsPrompt(ats), 1800, LLM_TIMEOUT_MS);
  const parsed = generatedBatchSchema.parse(json);
  const known = new Set(ats.riesgos.map((riesgo) => riesgo.id));
  const kept = parsed.preguntas.filter((question) => known.has(question.riesgoId));
  if (kept.length === 0) {
    const error = new Error("No questions with a known riesgoId");
    error.name = "LlmQuestionError";
    throw error;
  }
  return kept;
}

export function createLlmService({ client, model, log }) {
  return {
    async generateQuestions(ats, bank) {
      const started = Date.now();
      try {
        const kept = await requestQuestions(client, model, ats);
        const questions = mixWithBank(assignIds(kept), bank, MIN_BANK_QUESTIONS, MAX_QUIZ_QUESTIONS);
        const latencyMs = Date.now() - started;
        log(`llm generateQuestions latency_ms=${latencyMs} status=ok validated=true`);
        return { questions, source: "llm", latencyMs, validated: true, errorName: null };
      } catch (error) {
        const latencyMs = Date.now() - started;
        log(`llm generateQuestions latency_ms=${latencyMs} status=fallback error=${error.name}`);
        return {
          questions: bank.map((question) => cloneQuestion(question)),
          source: "bank",
          latencyMs,
          validated: false,
          errorName: error.name,
        };
      }
    },
    async writeFeedback(input) {
      const started = Date.now();
      try {
        const json = await complete(client, model, feedbackPrompt(input), 1800, LLM_TIMEOUT_MS);
        const parsed = feedbackTextSchema.parse(json);
        log(`llm writeFeedback latency_ms=${Date.now() - started} status=ok`);
        return parsed.texto;
      } catch (error) {
        log(`llm writeFeedback latency_ms=${Date.now() - started} status=fallback error=${error.name}`);
        throw error;
      }
    },
    async writeReportInsights(payload) {
      const started = Date.now();
      try {
        const json = await complete(client, model, insightsPrompt(payload), 1800, LLM_TIMEOUT_MS);
        const parsed = feedbackTextSchema.parse(json);
        log(`llm writeReportInsights latency_ms=${Date.now() - started} status=ok`);
        return parsed.texto;
      } catch (error) {
        log(`llm writeReportInsights latency_ms=${Date.now() - started} status=fallback error=${error.name}`);
        throw error;
      }
    },
    async draftQuestions(ats, count) {
      const started = Date.now();
      const json = await complete(client, model, draftPrompt(ats, count), 4000, DRAFT_TIMEOUT_MS);
      const list = Array.isArray(json?.preguntas) ? json.preguntas : [];
      const known = new Set(ats.riesgos.map((riesgo) => riesgo.id));
      const kept = [];
      for (const item of list) {
        const parsed = draftQuestionSchema.safeParse(item);
        if (!parsed.success || !known.has(parsed.data.riesgoId)) {
          continue;
        }
        const riesgo = ats.riesgos.find((entry) => entry.id === parsed.data.riesgoId);
        kept.push({
          riesgoId: parsed.data.riesgoId,
          enunciado: parsed.data.enunciado,
          explicacion: parsed.data.explicacion,
          opciones: parsed.data.opciones,
          fuenteAts: parsed.data.fuenteAts,
          critica: riesgo.criticidad === "alta",
          status: "draft",
        });
      }
      const questions = kept.slice(0, count);
      log(`llm draftQuestions latency_ms=${Date.now() - started} status=ok count=${questions.length}`);
      return questions;
    },
    async warmup() {
      const started = Date.now();
      try {
        await complete(client, model, 'Devolvé {"ok":true}.', 1800, LLM_TIMEOUT_MS);
        log(`llm warmup latency_ms=${Date.now() - started} status=ok`);
      } catch (error) {
        log(`llm warmup latency_ms=${Date.now() - started} status=fallback error=${error.name}`);
      }
    },
  };
}
