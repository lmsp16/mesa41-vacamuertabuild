import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadTasks } from "./content.js";
import { bankSchema, questionSchema } from "./schemas.js";
import { writeJsonAtomic } from "./store.js";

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

export async function appendDrafts({ tareaId, drafts, dir }) {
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
  return { appended: stamped.length, total: next.length };
}
