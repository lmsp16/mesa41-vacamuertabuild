import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { dataDir, loadTasks } from "../src/content.js";
import { readLlmConfig } from "../src/config.js";
import { createLlmClient, createLlmService } from "../src/llm.js";
import { bankSchema, questionSchema } from "../src/schemas.js";
import { writeJsonAtomic } from "../src/store.js";

function readCount(argv) {
  if (argv.length < 3 || argv.length > 4) {
    return null;
  }
  const tareaId = argv[2];
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tareaId)) {
    return null;
  }
  if (argv.length === 3) {
    return { tareaId, count: 18 };
  }
  const count = Number(argv[3]);
  if (!Number.isInteger(count) || count < 15 || count > 20) {
    return null;
  }
  return { tareaId, count };
}

function nextId(tareaId, used) {
  let number = 1;
  let id = `draft-${tareaId}-${number}`;
  while (used.has(id)) {
    number += 1;
    id = `draft-${tareaId}-${number}`;
  }
  used.add(id);
  return id;
}

export async function appendDrafts({ tareaId, count, drafts, dir }) {
  const tasks = loadTasks(dir);
  const task = tasks.find((item) => item.id === tareaId);
  if (!task) {
    throw new Error(`No existe el ATS ${tareaId}.`);
  }
  const filePath = path.join(dir, "bank", `${tareaId}.json`);
  const current = bankSchema.parse(JSON.parse(await readFile(filePath, "utf8")));
  const used = new Set(current.map((question) => question.id));
  const stamped = [];
  for (const draft of drafts) {
    if (draft.riesgoId && !task.riesgos.some((riesgo) => riesgo.id === draft.riesgoId)) {
      continue;
    }
    const parsed = questionSchema.safeParse({
      ...draft,
      id: nextId(tareaId, used),
      status: "draft",
    });
    if (!parsed.success) {
      continue;
    }
    stamped.push(parsed.data);
  }
  if (stamped.length === 0) {
    throw new Error("No quedaron borradores válidos para agregar.");
  }
  const next = bankSchema.parse([...current, ...stamped]);
  await writeJsonAtomic(filePath, next);
  return { appended: stamped.length, total: next.length, count };
}

async function main() {
  const args = readCount(process.argv);
  if (!args) {
    console.error("Uso: node server/scripts/draft-questions.js <tareaId> [count]");
    console.error("count es opcional y va de 15 a 20. Si no se pasa, son 18.");
    process.exitCode = 1;
    return;
  }
  const tasks = loadTasks(dataDir);
  const task = tasks.find((item) => item.id === args.tareaId);
  if (!task) {
    console.error(`No existe el ATS ${args.tareaId}.`);
    process.exitCode = 1;
    return;
  }
  const llmConfig = readLlmConfig(process.env);
  const llm = createLlmService({
    client: createLlmClient({ baseURL: llmConfig.baseURL, apiKey: llmConfig.apiKey }),
    model: llmConfig.model,
    log: (line) => {
      console.log(line);
    },
  });
  let drafts;
  try {
    drafts = await llm.draftQuestions(task, args.count);
  } catch (error) {
    console.error(`draft status=error name=${error.name}`);
    process.exitCode = 1;
    return;
  }
  try {
    const result = await appendDrafts({
      tareaId: args.tareaId,
      count: args.count,
      drafts,
      dir: dataDir,
    });
    console.log(`draft tarea=${args.tareaId} appended=${result.appended} total=${result.total}`);
  } catch (error) {
    console.error(`draft status=error name=${error.name}`);
    process.exitCode = 1;
  }
}

function isDirectRun() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return import.meta.url === pathToFileURL(entry).href;
}

if (isDirectRun()) {
  await main();
}
