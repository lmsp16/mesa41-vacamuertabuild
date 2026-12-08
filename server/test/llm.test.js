import { describe, expect, it } from "vitest";
import { dataDir, loadTasks } from "../src/content.js";
import { LLM_TIMEOUT_MS } from "../src/constants.js";
import { createLlmService, questionPlan } from "../src/llm.js";

function option(id, texto, correcta) {
  return { id, texto, correcta };
}

function bankQuestion(id, riesgoId) {
  return {
    id,
    riesgoId,
    prompt: `Banco ${id}`,
    explicacion: "Explicación del banco.",
    opciones: [option("a", "bien", true), option("b", "mal", false), option("c", "peor", false)],
  };
}

const ats = {
  id: "t",
  titulo: "Izaje",
  riesgos: [
    { id: "r-alta", nombre: "Carga", descripcion: "d", criticidad: "alta", controles: ["c"] },
    { id: "r-media", nombre: "Radio", descripcion: "d", criticidad: "media", controles: ["c"] },
  ],
};

const bank = [bankQuestion("bank-1", "r-alta"), bankQuestion("bank-2", "r-media"), bankQuestion("bank-3", "r-alta")];

function generated(riesgoId, prompt) {
  return {
    riesgoId,
    prompt,
    explicacion: "Porque es el único control que cierra el riesgo.",
    opciones: [option("a", "parar", true), option("b", "seguir", false)],
  };
}

function clientWith(handler) {
  const calls = [];
  return {
    calls,
    post: async (path, opts) => {
      calls.push({ path, opts });
      return handler(calls.length);
    },
  };
}

function service(client) {
  return createLlmService({
    client,
    model: "modelo-de-prueba",
    log: () => undefined,
  });
}

describe("generateQuestions", () => {
  it("pide más preguntas para criticidad alta", () => {
    const izaje = loadTasks(dataDir).find((task) => task.id === "izaje-con-grua");
    const plan = questionPlan(izaje);
    const count = (id) => plan.filter((item) => item === id).length;
    const alta = new Set(izaje.riesgos.filter((riesgo) => riesgo.criticidad === "alta").map((riesgo) => riesgo.id));
    const media = new Set(izaje.riesgos.filter((riesgo) => riesgo.criticidad === "media").map((riesgo) => riesgo.id));
    const altaCount = plan.filter((id) => alta.has(id)).length;
    const mediaCount = plan.filter((id) => media.has(id)).length;
    expect(altaCount).toBeGreaterThan(mediaCount);
    expect(count(izaje.riesgos.find((riesgo) => riesgo.criticidad === "alta").id)).toBeGreaterThan(0);
  });

  it("acepta una salida válida y mezcla el banco", async () => {
    const client = clientWith(async () => ({
      choices: [{ message: { content: JSON.stringify({ preguntas: [generated("r-alta", "Pregunta nueva")] }) } }],
    }));
    const result = await service(client).generateQuestions(ats, bank);

    expect(client.calls).toHaveLength(1);
    expect(client.calls[0].opts.timeout).toBe(LLM_TIMEOUT_MS);
    expect(client.calls[0].opts.body.response_format).toEqual({ type: "json_object" });
    expect(client.calls[0].opts.body.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(client.calls[0].opts.body.model).toBe("modelo-de-prueba");
    expect(result.source).toBe("llm");
    expect(result.validated).toBe(true);
    expect(result.questions.map((question) => question.id)).toEqual(expect.arrayContaining(["bank-1", "bank-2"]));
    expect(result.questions.some((question) => question.id.startsWith("gen-"))).toBe(true);
    for (const question of result.questions) {
      expect(question.opciones.filter((opcion) => opcion.correcta)).toHaveLength(1);
    }
  });

  it("descarta un riesgoId desconocido", async () => {
    const client = clientWith(async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              preguntas: [generated("r-alta", "Sirve"), generated("no-existe", "No sirve")],
            }),
          },
        },
      ],
    }));
    const result = await service(client).generateQuestions(ats, bank);
    expect(result.source).toBe("llm");
    expect(result.questions.some((question) => question.riesgoId === "no-existe")).toBe(false);
    expect(result.questions.some((question) => question.prompt === "Sirve")).toBe(true);
  });

  it("cae al banco si la salida no valida", async () => {
    const client = clientWith(async () => ({
      choices: [{ message: { content: JSON.stringify({ preguntas: "no" }) } }],
    }));
    const result = await service(client).generateQuestions(ats, bank);
    expect(client.calls).toHaveLength(2);
    expect(result.source).toBe("bank");
    expect(result.validated).toBe(false);
    expect(result.questions.map((question) => question.id)).toEqual(["bank-1", "bank-2", "bank-3"]);
  });

  it("cae al banco si la llamada se corta por tiempo", async () => {
    const client = clientWith(async () => {
      const error = new Error("timed out");
      error.name = "APIConnectionTimeoutError";
      throw error;
    });
    const result = await service(client).generateQuestions(ats, bank);
    expect(client.calls).toHaveLength(2);
    expect(result.source).toBe("bank");
    expect(result.errorName).toBe("APIConnectionTimeoutError");
    expect(result.questions.map((question) => question.id)).toEqual(["bank-1", "bank-2", "bank-3"]);
  });
});
