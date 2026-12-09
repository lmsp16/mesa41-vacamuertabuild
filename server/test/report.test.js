import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { buildReport, insightPayload } from "../src/report.js";
import { CONTRATISTA_B, RECENT_FROM } from "../scripts/seed.js";
import { dataDir, loadContent } from "../src/content.js";
import { CANNED_INSIGHTS } from "../src/deadline.js";

const tasks = [
  {
    id: "t1",
    titulo: "Tarea de prueba",
    riesgos: [
      { id: "r-alta", nombre: "Riesgo crítico", criticidad: "alta" },
      { id: "r-baja", nombre: "Riesgo menor", criticidad: "baja" },
    ],
  },
];

function stored({ quizId, operario, puntaje, semaforo, porRiesgo, creado }) {
  return {
    quizId,
    operario,
    contratista: "Norte",
    tareaId: "t1",
    puntaje,
    semaforo,
    porRiesgo,
    feedback: null,
    feedbackError: null,
    creado,
  };
}

const fixture = [
  stored({
    quizId: "q-ana",
    operario: "Ana",
    puntaje: 50,
    semaforo: "rojo",
    creado: "2026-11-01T00:00:00.000Z",
    porRiesgo: [
      { riesgoId: "r-alta", aciertos: 0, total: 1, fallado: true },
      { riesgoId: "r-baja", aciertos: 1, total: 1, fallado: false },
    ],
  }),
  stored({
    quizId: "q-beto",
    operario: "Beto",
    puntaje: 100,
    semaforo: "verde",
    creado: "2026-11-02T00:00:00.000Z",
    porRiesgo: [
      { riesgoId: "r-alta", aciertos: 1, total: 1, fallado: false },
      { riesgoId: "r-baja", aciertos: 1, total: 1, fallado: false },
    ],
  }),
];

describe("reporte", () => {
  it("calcula promedios, rojos y brechas sobre un fixture", () => {
    const report = buildReport(fixture, tasks, "");
    expect(report.resumen.promedio).toBe(75);
    expect(report.resumen.enRojo).toBe(1);
    expect(report.promedioPorRiesgo.find((row) => row.riesgoId === "r-alta").promedio).toBe(50);
    expect(report.promedioPorRiesgo.find((row) => row.riesgoId === "r-baja").promedio).toBe(100);
    expect(report.operariosEnRojo.map((row) => row.operario)).toEqual(["Ana"]);
    expect(report.brechas[0].riesgoId).toBe("r-alta");
  });

  it("le pasa a la IA los números calculados y no las filas crudas", async () => {
    const report = buildReport(fixture, tasks, "");
    const expected = insightPayload(report);
    const seen = [];
    const app = createApp({
      webDist: null,
      content: { tasks, bank: new Map(), operarios: [], seedResultados: fixture },
      llm: {
        async generateQuestions() {
          throw new Error("no");
        },
        async writeFeedback() {
          return "ok";
        },
        async writeReportInsights(payload) {
          seen.push(payload);
          return "Capacitar primero el riesgo crítico.";
        },
      },
      resultsPath: "unused-report-results.json",
      questionMs: 20000,
      demo: { operario: "", contratista: "", tareaId: "" },
      random: Math.random,
    });
    const response = await request(app).get("/api/report");
    expect(response.status).toBe(200);
    expect(seen).toEqual([expected]);
    expect(seen[0].promedioGeneral).toBe(75);
    expect(seen[0].filas).toBeUndefined();
    expect(JSON.stringify(seen[0])).not.toContain("opcion");
    expect(JSON.stringify(seen[0])).not.toContain("correcta");
    expect(response.body.insights).toBe("Capacitar primero el riesgo crítico.");
    expect(response.body.resumen.promedio).toBe(75);
  });

  it("sigue devolviendo los números si la IA falla", async () => {
    const app = createApp({
      webDist: null,
      content: { tasks, bank: new Map(), operarios: [], seedResultados: fixture },
      llm: {
        async generateQuestions() {
          throw new Error("no");
        },
        async writeFeedback() {
          return "ok";
        },
        async writeReportInsights() {
          throw Object.assign(new Error("down"), { name: "APIConnectionError" });
        },
      },
      resultsPath: "unused-report-results-2.json",
      questionMs: 20000,
      demo: { operario: "", contratista: "", tareaId: "" },
      random: Math.random,
    });
    const response = await request(app).get("/api/report");
    expect(response.status).toBe(200);
    expect(response.body.resumen.promedio).toBe(75);
    expect(response.body.insights).toBe(CANNED_INSIGHTS);
    expect(response.body.insightsError).toBeNull();
  });

  it("planta que la contratista B falla altura y que los ingresos recientes fallan más", () => {
    const loaded = loadContent(dataDir);
    const alturaB = loaded.seedResultados.filter(
      (row) => row.contratista === CONTRATISTA_B && row.tareaId === "trabajo-en-altura",
    );
    expect(alturaB.length).toBeGreaterThan(0);
    expect(alturaB.every((row) => row.semaforo === "rojo")).toBe(true);

    const recentIds = new Set(
      loaded.operarios.filter((operario) => operario.ingreso >= RECENT_FROM).map((operario) => operario.nombre),
    );
    const recent = loaded.seedResultados.filter((row) => recentIds.has(row.operario));
    const veterans = loaded.seedResultados.filter((row) => !recentIds.has(row.operario));
    const average = (rows) => rows.reduce((sum, row) => sum + row.puntaje, 0) / rows.length;
    expect(recent.length).toBeGreaterThan(0);
    expect(average(recent)).toBeLessThan(average(veterans));
  });
});
