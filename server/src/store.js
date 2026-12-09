import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { storedResultSchema } from "./schemas.js";

const resultsFileSchema = z.array(storedResultSchema);

async function readResultFile(resultsPath) {
  let text;
  try {
    text = await readFile(resultsPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
  const parsed = resultsFileSchema.safeParse(JSON.parse(text));
  if (!parsed.success) {
    throw new Error("results.json no tiene el formato esperado.");
  }
  return parsed.data;
}

export async function writeJsonAtomic(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp`;
  await writeFile(tempPath, JSON.stringify(value, null, 2), "utf8");
  await rm(filePath, { force: true });
  await rename(tempPath, filePath);
}

async function writeResultFile(resultsPath, resultados) {
  await writeJsonAtomic(resultsPath, resultados);
}

export function createStore(resultsPath) {
  const sessions = new Map();
  let queue = Promise.resolve();

  function enqueue(task) {
    const run = queue.then(task, task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  return {
    putSession(session) {
      sessions.set(session.quizId, session);
    },
    getSession(quizId) {
      return sessions.get(quizId) ?? null;
    },
    saveResult(result) {
      return enqueue(async () => {
        const all = await readResultFile(resultsPath);
        all.push(result);
        await writeResultFile(resultsPath, all);
      });
    },
    updateResult(quizId, patch) {
      return enqueue(async () => {
        const all = await readResultFile(resultsPath);
        const index = all.findIndex((item) => item.quizId === quizId);
        if (index < 0) {
          return;
        }
        all[index] = { ...all[index], ...patch };
        const parsed = resultsFileSchema.parse(all);
        await writeResultFile(resultsPath, parsed);
      });
    },
    readResults() {
      return enqueue(async () => readResultFile(resultsPath));
    },
  };
}
