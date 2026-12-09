import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { dataDir, loadContent } from "../src/content.js";
import { ANSWER_MARGIN_MS } from "../src/constants.js";
import { cloneQuestion } from "../src/quiz.js";
import { resolveIdentity } from "../src/quizService.js";

const content = loadContent(dataDir);

function tempResultsPath() {
  return path.join(mkdtempSync(path.join(tmpdir(), "primer-paso-")), "results.json");
}

function collectKeys(value, keys) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeys(item, keys);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      collectKeys(child, keys);
    }
  }
}

function appWith(extra) {
  return createApp({
    webDist: null,
    content,
    resultsPath: tempResultsPath(),
    questionMs: 20000,
    demo: { operario: "", contratista: "", tareaId: "" },
    random: Math.random,
    llm: null,
    ...extra,
  });
}

describe("identidad", () => {
  it("resuelve el legajo a la contratista y no devuelve el nombre", () => {
    const known = resolveIdentity(content.operarios, "1001", "Demo");
    expect(known).toEqual({ operario: "1001", contratista: "Andes Servicios Petroleros" });
    expect(JSON.stringify(known).includes("Mateo")).toBe(false);

    expect(resolveIdentity(content.operarios, "9999", "Demo")).toEqual({
      operario: "9999",
      contratista: "Demo",
    });
  });
});

describe("quiz", () => {
  it("no manda la correcta, rechaza la respuesta tarde y guarda el resultado", async () => {
    const resultsPath = tempResultsPath();
    const app = createApp({
      webDist: null,
      content,
      llm: null,
      resultsPath,
      questionMs: 20000,
      demo: { operario: "", contratista: "", tareaId: "" },
      random: () => 0,
    });
    const bank = content.bank.get("izaje-con-grua");
    const before = bank[0].opciones.map((opcion) => opcion.id).join(",");
    const started = await request(app).post("/api/quiz").send({
      operario: "Demo Perez",
      contratista: "Andes Servicios Petroleros",
      tareaId: "izaje-con-grua",
    });

    expect(started.status).toBe(200);
    const keys = new Set();
    collectKeys(started.body, keys);
    expect(keys.has("correcta")).toBe(false);
    expect(keys.has("explicacion")).toBe(false);
    expect(bank[0].opciones.map((opcion) => opcion.id).join(",")).toBe(before);

    const first = started.body.questions[0];
    const original = bank.find((question) => question.id === first.id);
    expect(first.opciones.map((opcion) => opcion.id).join(",")).not.toBe(
      original.opciones.map((opcion) => opcion.id).join(","),
    );
    const correctId = original.opciones.find((opcion) => opcion.correcta).id;
    const late = await request(app).post("/api/answer").send({
      quizId: started.body.quizId,
      preguntaId: first.id,
      opcion: correctId,
      ms: 20000 + ANSWER_MARGIN_MS + 1,
    });
    expect(late.status).toBe(200);
    expect(late.body.correcta).toBe(false);
    expect(late.body.explicacion.length).toBeGreaterThan(0);

    const second = started.body.questions[1];
    const missing = await request(app).post("/api/answer").send({
      quizId: started.body.quizId,
      preguntaId: second.id,
      opcion: "",
      ms: 1000,
    });
    expect(missing.body.correcta).toBe(false);

    for (const question of started.body.questions.slice(2)) {
      const answer = await request(app).post("/api/answer").send({
        quizId: started.body.quizId,
        preguntaId: question.id,
        opcion: "",
        ms: 1000,
      });
      expect(answer.status).toBe(200);
    }

    const result = await request(app).get(`/api/result/${started.body.quizId}`);
    expect(result.status).toBe(200);
    expect(result.body.operario).toBe("Demo Perez");
    expect(typeof result.body.puntaje).toBe("number");
    expect(["verde", "amarillo", "rojo"]).toContain(result.body.semaforo);
    expect(result.body.porRiesgo.length).toBeGreaterThan(0);

    const saved = JSON.parse(readFileSync(resultsPath, "utf8"));
    expect(saved.some((row) => row.operario === "Demo Perez")).toBe(true);

    const report = await request(app).get("/api/report").query({ contratista: "Andes Servicios Petroleros" });
    expect(report.status).toBe(200);
    expect(report.body.filas.some((row) => row.operario === "Demo Perez")).toBe(true);

    const missingQuiz = await request(app).get("/api/result/no-existe");
    expect(missingQuiz.status).toBe(404);
  });

  it("el feedback recibe el puntaje ya calculado", async () => {
    const seen = [];
    const app = appWith({
      llm: {
        async generateQuestions(_task, bank) {
          return {
            questions: bank.map((question) => cloneQuestion(question)),
            source: "bank",
            validated: true,
            latencyMs: 1,
            errorName: null,
          };
        },
        async writeFeedback(input) {
          seen.push(input);
          return "Repasemos juntos lo que falló, sin frenar la tarea.";
        },
        async writeReportInsights() {
          return "Capacitar.";
        },
      },
    });
    const started = await request(app).post("/api/quiz").send({
      operario: "Ana",
      contratista: "Norte",
      tareaId: "trabajo-en-caliente",
    });
    for (const question of started.body.questions) {
      await request(app).post("/api/answer").send({
        quizId: started.body.quizId,
        preguntaId: question.id,
        opcion: "",
        ms: 500,
      });
    }
    const result = await request(app).get(`/api/result/${started.body.quizId}`);
    expect(result.body.feedback).toBeNull();
    expect(seen).toHaveLength(0);
    const feedback = await request(app).get(`/api/result/${started.body.quizId}/feedback`);
    expect(feedback.status).toBe(200);
    expect(seen).toHaveLength(1);
    expect(seen[0].puntaje).toBe(result.body.puntaje);
    expect(Array.isArray(seen[0].riesgosFallados)).toBe(true);
    expect(JSON.stringify(seen[0])).not.toContain("opcion");
    expect(feedback.body.texto).toBe("Repasemos juntos lo que falló, sin frenar la tarea.");
  });
});
