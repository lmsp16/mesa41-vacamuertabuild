import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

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

const serveWeb = process.argv.includes("--serve-web");
const webDist = serveWeb
  ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/dist")
  : null;

const app = createApp({ webDist });

app.listen(port, host, () => {
  console.log(`Primer Paso listening on http://${host}:${port}`);
});
