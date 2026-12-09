import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { atsSchema, bankSchema } from "../src/schemas.js";

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function listJson(directory) {
  return readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => readJson(path.join(directory, name)));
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

function listBanks() {
  return readdirSync(path.join(dataDir, "bank"))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({
      atsId: name.slice(0, -".json".length),
      preguntas: bankSchema.parse(readJson(path.join(dataDir, "bank", name))),
    }));
}

describe("ATS y banco", () => {
  const atsDocuments = listJson(path.join(dataDir, "ats")).map((document) => atsSchema.parse(document));
  const banks = listBanks();
  const atsById = new Map(atsDocuments.map((ats) => [ats.id, ats]));

  it("carga los ATS que pasan el esquema, incluido uno sin riesgo alto", () => {
    expect(atsDocuments).toHaveLength(4);
    expect(atsDocuments.map((ats) => ats.id).sort()).toEqual([
      "izaje-con-grua",
      "orden-y-limpieza",
      "trabajo-en-altura",
      "trabajo-en-caliente",
    ]);
    const limpieza = atsById.get("orden-y-limpieza");
    expect(limpieza.riesgos.some((riesgo) => riesgo.criticidad === "alta")).toBe(false);
    expect(limpieza.riesgos.some((riesgo) => riesgo.criticidad === "media")).toBe(true);
    expect(limpieza.riesgos.some((riesgo) => riesgo.criticidad === "baja")).toBe(true);
  });

  it("cada pregunta pasa el esquema, apunta a un riesgo del ATS y tiene una sola opción correcta", () => {
    expect(banks).toHaveLength(4);

    for (const bank of banks) {
      const ats = atsById.get(bank.atsId);
      expect(ats).toBeTruthy();
      const riskIds = new Set(ats.riesgos.map((riesgo) => riesgo.id));

      expect(bank.preguntas.filter((pregunta) => pregunta.status === "approved").length).toBeGreaterThanOrEqual(6);

      for (const pregunta of bank.preguntas) {
        expect(riskIds.has(pregunta.riesgoId)).toBe(true);
        expect(pregunta.opciones.filter((opcion) => opcion.correcta)).toHaveLength(1);
        expect(pregunta.fuenteAts.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("GET /api/tasks", () => {
  const app = createApp({ webDist: null });

  it("devuelve los ATS sin preguntas ni respuestas", async () => {
    const banks = listBanks();
    const response = await request(app).get("/api/tasks");

    expect(response.status).toBe(200);
    expect(response.body.map((ats) => ats.id).sort()).toEqual([
      "izaje-con-grua",
      "orden-y-limpieza",
      "trabajo-en-altura",
      "trabajo-en-caliente",
    ]);

    const keys = new Set();
    collectKeys(response.body, keys);
    expect(keys.has("correcta")).toBe(false);
    expect(keys.has("explicacion")).toBe(false);
    expect(keys.has("preguntas")).toBe(false);
    expect(keys.has("enunciado")).toBe(false);
    expect(keys.has("opciones")).toBe(false);

    const serialized = JSON.stringify(response.body);
    for (const bank of banks) {
      for (const pregunta of bank.preguntas) {
        expect(serialized.includes(pregunta.enunciado)).toBe(false);
        expect(serialized.includes(pregunta.explicacion)).toBe(false);
      }
    }
  });

  it("devuelve un ATS por id y 404 si no existe", async () => {
    const found = await request(app).get("/api/tasks/izaje-con-grua");
    expect(found.status).toBe(200);
    expect(found.body.id).toBe("izaje-con-grua");
    expect(found.body.riesgos.length).toBeGreaterThanOrEqual(4);

    const keys = new Set();
    collectKeys(found.body, keys);
    expect(keys.has("correcta")).toBe(false);
    expect(keys.has("explicacion")).toBe(false);
    expect(keys.has("preguntas")).toBe(false);

    const missing = await request(app).get("/api/tasks/no-existe");
    expect(missing.status).toBe(404);
  });
});
