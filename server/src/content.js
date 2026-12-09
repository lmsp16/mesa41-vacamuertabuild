import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { atsSchema, bankSchema, operarioSchema, storedResultSchema } from "./schemas.js";
import { z } from "zod";

export const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");

const TASK_ORDER = ["trabajo-en-altura", "izaje-con-grua", "trabajo-en-caliente", "orden-y-limpieza"];

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function parseOrThrow(schema, value, label) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues[0].message}`);
  }
  return parsed.data;
}

export function loadTasks(dir) {
  const folder = path.join(dir, "ats");
  const files = readdirSync(folder).filter((name) => name.endsWith(".json")).sort();
  const tasks = files.map((name) => {
    const id = name.slice(0, -".json".length);
    const task = parseOrThrow(atsSchema, readJson(path.join(folder, name)), `ATS ${name}`);
    if (task.id !== id) {
      throw new Error(`ATS ${name} tiene id ${task.id}.`);
    }
    return task;
  });
  if (tasks.length !== TASK_ORDER.length) {
    throw new Error(`Se esperaban ${TASK_ORDER.length} ATS y hay ${tasks.length}.`);
  }
  for (const task of tasks) {
    if (!TASK_ORDER.includes(task.id)) {
      throw new Error(`ATS ${task.id} no está en el orden conocido.`);
    }
  }
  const riskIds = tasks.flatMap((task) => task.riesgos.map((riesgo) => riesgo.id));
  if (new Set(riskIds).size !== riskIds.length) {
    throw new Error("Hay ids de riesgo repetidos entre ATS.");
  }
  return tasks.sort((left, right) => TASK_ORDER.indexOf(left.id) - TASK_ORDER.indexOf(right.id));
}

export function loadBank(dir, tasks) {
  const folder = path.join(dir, "bank");
  const bank = new Map();
  const files = readdirSync(folder).filter((name) => name.endsWith(".json"));
  for (const name of files) {
    const id = name.slice(0, -".json".length);
    const questions = parseOrThrow(bankSchema, readJson(path.join(folder, name)), `Banco ${name}`);
    const ids = questions.map((question) => question.id);
    if (new Set(ids).size !== ids.length) {
      throw new Error(`Banco ${name} tiene ids de pregunta repetidos.`);
    }
    bank.set(id, questions.map((question) => toRuntimeQuestion(question)));
  }
  for (const task of tasks) {
    const questions = bank.get(task.id);
    if (!questions) {
      throw new Error(`Falta el banco de ${task.id}.`);
    }
    const riskIds = new Set(task.riesgos.map((riesgo) => riesgo.id));
    for (const question of questions) {
      if (!riskIds.has(question.riesgoId)) {
        throw new Error(`La pregunta ${question.id} apunta a un riesgo inexistente.`);
      }
    }
  }
  for (const id of bank.keys()) {
    if (!tasks.some((task) => task.id === id)) {
      throw new Error(`El banco ${id} no tiene ATS.`);
    }
  }
  return bank;
}

export function loadSeed(dir) {
  const folder = path.join(dir, "seed");
  const operarios = parseOrThrow(
    z.array(operarioSchema),
    readJson(path.join(folder, "operarios.json")),
    "operarios",
  );
  const resultados = parseOrThrow(
    z.array(storedResultSchema),
    readJson(path.join(folder, "resultados.json")),
    "resultados",
  );
  return { operarios, resultados };
}

export function toRuntimeQuestion(question) {
  return {
    id: question.id,
    riesgoId: question.riesgoId,
    prompt: question.enunciado,
    explicacion: question.explicacion,
    opciones: question.opciones.map((opcion) => ({
      id: opcion.id,
      texto: opcion.texto,
      correcta: opcion.correcta,
    })),
    status: question.status,
    critica: question.critica,
    fuenteAts: question.fuenteAts,
  };
}

export function toStoredQuestion(question) {
  return {
    id: question.id,
    riesgoId: question.riesgoId,
    enunciado: question.prompt,
    explicacion: question.explicacion,
    opciones: question.opciones.map((opcion) => ({
      id: opcion.id,
      texto: opcion.texto,
      correcta: opcion.correcta,
    })),
    status: question.status,
    critica: question.critica,
    fuenteAts: question.fuenteAts,
  };
}

export function loadContent(dir) {
  const tasks = loadTasks(dir);
  const bank = loadBank(dir, tasks);
  const seed = loadSeed(dir);
  return {
    tasks,
    bank,
    operarios: seed.operarios,
    seedResultados: seed.resultados,
    dir,
  };
}

export async function verifyStudyUrls(tasks, fetchImpl) {
  const urls = [];
  for (const task of tasks) {
    for (const riesgo of task.riesgos) {
      if (!urls.includes(riesgo.recurso.url)) {
        urls.push(riesgo.recurso.url);
      }
    }
  }
  const failures = [];
  await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await fetchImpl(url, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(12000),
          headers: { "user-agent": "Mozilla/5.0 (compatible; PrimerPaso/1.0)" },
        });
        if (!response.ok) {
          failures.push(`${response.status} ${url}`);
        }
      } catch (error) {
        failures.push(`${error.name} ${url}`);
      }
    }),
  );
  if (failures.length > 0) {
    throw new Error(`Study links failed: ${failures.join(" | ")}`);
  }
}
