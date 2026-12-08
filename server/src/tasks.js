import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { atsSchema, bankSchema } from "./schemas.js";

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function listJsonFiles(directory) {
  return readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort();
}

export function loadCatalog() {
  const tasks = listJsonFiles(path.join(dataDir, "ats")).map((name) => {
    return atsSchema.parse(readJson(path.join(dataDir, "ats", name)));
  });

  tasks.sort((left, right) => {
    if (left.id < right.id) {
      return -1;
    }
    if (left.id > right.id) {
      return 1;
    }
    return 0;
  });

  const ids = tasks.map((task) => task.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Hay ATS con id repetido.");
  }

  const tasksById = new Map(tasks.map((task) => [task.id, task]));

  for (const name of listJsonFiles(path.join(dataDir, "bank"))) {
    const atsId = name.slice(0, -".json".length);
    const preguntas = bankSchema.parse(readJson(path.join(dataDir, "bank", name)));
    const task = tasksById.get(atsId);
    if (!task) {
      throw new Error(`El banco ${name} apunta a un ATS inexistente: ${atsId}.`);
    }

    const riskIds = new Set(task.riesgos.map((riesgo) => riesgo.id));
    for (const pregunta of preguntas) {
      if (!riskIds.has(pregunta.riesgoId)) {
        throw new Error(
          `La pregunta ${pregunta.id} apunta a un riesgo inexistente: ${pregunta.riesgoId}.`,
        );
      }
    }
  }

  return tasks;
}

export function findTask(tasks, id) {
  return tasks.find((task) => task.id === id);
}
