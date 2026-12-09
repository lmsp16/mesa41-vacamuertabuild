import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { readDemoConfig, readLlmConfig, readQuestionMs } from "./config.js";
import { dataDir, loadContent, verifyStudyUrls } from "./content.js";
import { createLlmClient, createLlmService } from "./llm.js";

const portValue = process.env.PORT;
const host = process.env.HOST;

if (!portValue) {
  throw new Error("PORT is required. Copy .env.example to .env at the repo root.");
}
if (!host) {
  throw new Error("HOST is required. Copy .env.example to .env at the repo root.");
}

const port = Number(portValue);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535.");
}

const llmConfig = readLlmConfig(process.env);
const llm = createLlmService({
  client: createLlmClient({ baseURL: llmConfig.baseURL, apiKey: llmConfig.apiKey }),
  model: llmConfig.model,
  log: (line) => {
    console.log(line);
  },
});

const serveWeb = process.argv.includes("--serve-web");
const webDist = serveWeb
  ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/dist")
  : null;

const content = loadContent(dataDir);
try {
  await verifyStudyUrls(content.tasks, fetch);
} catch (error) {
  console.warn(`Study links warning: ${error.message}`);
}
const app = createApp({
  webDist,
  content,
  llm,
  resultsPath: path.join(dataDir, "results.json"),
  questionMs: readQuestionMs(process.env),
  demo: readDemoConfig(process.env),
  random: Math.random,
});

app.listen(port, host, () => {
  console.log(`Primer Paso listening on http://${host}:${port}`);
  void llm.warmup();
});
