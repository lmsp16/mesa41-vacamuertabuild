import { describe, expect, it } from "vitest";
import { dataDir, loadTasks, verifyStudyUrls } from "../src/content.js";

describe("links de estudio", () => {
  it("falla si una URL pública no responde bien", async () => {
    const tasks = loadTasks(dataDir);
    const fetchImpl = async () => ({ ok: false, status: 404 });
    await expect(verifyStudyUrls(tasks, fetchImpl)).rejects.toThrow(/404/);
  });
});
