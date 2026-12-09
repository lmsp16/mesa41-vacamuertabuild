import { readFile } from "node:fs/promises";
import path from "node:path";
import { toRuntimeQuestion, toStoredQuestion } from "./content.js";
import { appendDrafts } from "./drafts.js";
import { httpError } from "./http.js";
import { bankSchema, questionSchema, smePatchSchema } from "./schemas.js";
import { writeJsonAtomic } from "./store.js";

const TASK_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function bankPath(content, tareaId) {
  if (!content.dir || !TASK_ID.test(tareaId)) {
    throw httpError(404, "Tarea no encontrada.");
  }
  if (!content.tasks.some((task) => task.id === tareaId)) {
    throw httpError(404, "Tarea no encontrada.");
  }
  return path.join(content.dir, "bank", `${tareaId}.json`);
}

export function createBankService(content) {
  const queues = new Map();

  function enqueue(tareaId, task) {
    const previous = queues.get(tareaId) ?? Promise.resolve();
    const run = previous.then(task, task);
    queues.set(
      tareaId,
      run.then(
        () => undefined,
        () => undefined,
      ),
    );
    return run;
  }

  return {
    list(tareaId) {
      bankPath(content, tareaId);
      const questions = content.bank.get(tareaId);
      if (!questions) {
        throw httpError(404, "Tarea no encontrada.");
      }
      return questions.map((question) => toStoredQuestion(question));
    },
    patch(tareaId, preguntaId, body) {
      const parsedPatch = smePatchSchema.safeParse(body);
      if (!parsedPatch.success) {
        throw httpError(400, "Datos inválidos.");
      }
      if (!TASK_ID.test(preguntaId)) {
        throw httpError(404, "Pregunta no encontrada.");
      }
      const filePath = bankPath(content, tareaId);
      return enqueue(tareaId, async () => {
        const current = bankSchema.parse(JSON.parse(await readFile(filePath, "utf8")));
        const index = current.findIndex((question) => question.id === preguntaId);
        if (index < 0) {
          throw httpError(404, "Pregunta no encontrada.");
        }
        const merged = questionSchema.safeParse({ ...current[index], ...parsedPatch.data });
        if (!merged.success) {
          throw httpError(400, "Datos inválidos.");
        }
        const next = current.map((question, itemIndex) => (itemIndex === index ? merged.data : question));
        const stored = bankSchema.parse(next);
        await writeJsonAtomic(filePath, stored);
        content.bank.set(
          tareaId,
          stored.map((question) => toRuntimeQuestion(question)),
        );
        return merged.data;
      });
    },
    appendDrafts(tareaId, drafts) {
      const filePath = bankPath(content, tareaId);
      return enqueue(tareaId, async () => {
        let result;
        try {
          result = await appendDrafts({ tareaId, drafts, dir: content.dir });
        } catch {
          throw httpError(502, "No se pudieron generar preguntas.");
        }
        const stored = bankSchema.parse(JSON.parse(await readFile(filePath, "utf8")));
        content.bank.set(
          tareaId,
          stored.map((question) => toRuntimeQuestion(question)),
        );
        return { appended: result.appended, preguntas: stored };
      });
    },
  };
}
