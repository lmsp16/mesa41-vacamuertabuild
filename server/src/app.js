import express from "express";
import path from "node:path";

export function createApp({ webDist }) {
  if (webDist === undefined) {
    throw new Error("webDist is required. Pass null when the server does not serve the web build.");
  }

  const app = express();

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  if (webDist !== null) {
    app.use(express.static(webDist));
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        next();
        return;
      }
      if (req.path.startsWith("/api")) {
        next();
        return;
      }
      res.sendFile(path.join(webDist, "index.html"));
    });
  }

  return app;
}
