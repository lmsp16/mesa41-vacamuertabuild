import express from "express";
import path from "node:path";
import { createBankService } from "./bankService.js";
import { readDemoConfig, readQuestionMs } from "./config.js";
import { LIVE_DRAFT_COUNT, LLM_TIMEOUT_MS } from "./constants.js";
import { dataDir, loadContent } from "./content.js";
import { CANNED_INSIGHTS, withDeadline } from "./deadline.js";
import { httpError } from "./http.js";
import { createQuizService } from "./quizService.js";
import { buildReport, insightPayload } from "./report.js";
import { answerRequestSchema, quizRequestSchema } from "./schemas.js";
import { createStore } from "./store.js";

function parseBody(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw httpError(400, "Datos inválidos.");
  }
  return parsed.data;
}

export function createApp({ webDist, content, llm, resultsPath, questionMs, demo, random }) {
  if (webDist === undefined) {
    throw new Error("webDist is required. Pass null when the server does not serve the web build.");
  }

  const resolvedContent = content === undefined ? loadContent(dataDir) : content;
  const resolvedQuestionMs = questionMs === undefined ? readQuestionMs(process.env) : questionMs;
  const resolvedDemo = demo === undefined ? readDemoConfig(process.env) : demo;
  const resolvedRandom = random === undefined ? Math.random : random;
  const resolvedResultsPath = resultsPath === undefined ? path.join(dataDir, "results.json") : resultsPath;
  const resolvedLlm = llm === undefined ? null : llm;
  const store = createStore(resolvedResultsPath);
  const bank = createBankService(resolvedContent);
  const quizzes = createQuizService({
    content: resolvedContent,
    llm: resolvedLlm,
    store,
    questionMs: resolvedQuestionMs,
    random: resolvedRandom,
  });
  const app = express();
  app.use(express.json({ limit: "32kb" }));
  app.use((req, res, next) => {
    if (
      req.path === "/api/quiz" ||
      req.path === "/api/answer" ||
      req.path.startsWith("/api/result/") ||
      req.path.startsWith("/api/sme/")
    ) {
      res.on("finish", () => {
        console.log(`api ${req.method} ${req.originalUrl} ${res.statusCode}`);
      });
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.get("/api/config", (_req, res) => {
    res.json({
      questionMs: resolvedQuestionMs,
      demo: resolvedDemo,
    });
  });

  app.get("/api/operarios", (_req, res) => {
    res.json({ operarios: resolvedContent.operarios });
  });

  app.get("/api/tasks", (_req, res) => {
    res.status(200).json(resolvedContent.tasks);
  });

  app.get("/api/tasks/:id", (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      res.status(404).json({ error: "No existe un ATS con ese id." });
      return;
    }
    const task = resolvedContent.tasks.find((item) => item.id === id);
    if (!task) {
      res.status(404).json({ error: "No existe un ATS con ese id." });
      return;
    }
    res.status(200).json(task);
  });

  app.post("/api/quiz", async (req, res, next) => {
    try {
      const body = parseBody(quizRequestSchema, req.body);
      res.status(200).json(await quizzes.start(body));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/answer", async (req, res, next) => {
    try {
      const raw = req.body ?? {};
      const body = parseBody(answerRequestSchema, {
        ...raw,
        opcion: typeof raw.opcion === "string" ? raw.opcion : "",
      });
      res.status(200).json(await quizzes.answer(body));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/result/:quizId/feedback", async (req, res, next) => {
    try {
      res.status(200).json(await quizzes.feedback(req.params.quizId));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/result/:quizId", async (req, res, next) => {
    try {
      res.status(200).json(await quizzes.result(req.params.quizId));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/sme/bank/:tareaId/drafts", async (req, res, next) => {
    try {
      if (!resolvedLlm) {
        throw httpError(503, "La IA no está configurada.");
      }
      const tareaId = req.params.tareaId;
      const task = resolvedContent.tasks.find((item) => item.id === tareaId);
      if (!task) {
        throw httpError(404, "Tarea no encontrada.");
      }
      let drafts;
      try {
        drafts = await resolvedLlm.draftQuestions(task, LIVE_DRAFT_COUNT);
      } catch (error) {
        console.error(`llm draftQuestions status=error name=${error.name}`);
        throw httpError(502, "No se pudieron generar preguntas.");
      }
      if (drafts.length === 0) {
        throw httpError(502, "No se pudieron generar preguntas.");
      }
      res.status(200).json(await bank.appendDrafts(tareaId, drafts));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/sme/bank/:tareaId", (req, res, next) => {
    try {
      res.status(200).json({ preguntas: bank.list(req.params.tareaId) });
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/sme/bank/:tareaId/:preguntaId", async (req, res, next) => {
    try {
      res.status(200).json(await bank.patch(req.params.tareaId, req.params.preguntaId, req.body ?? {}));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/report", async (req, res, next) => {
    try {
      const raw = req.query.contratista;
      const contratista = typeof raw === "string" ? raw.trim() : "";
      const live = await store.readResults();
      const report = buildReport(
        [...resolvedContent.seedResultados, ...live],
        resolvedContent.tasks,
        contratista,
      );
      const payload = insightPayload(report);
      let insights = null;
      let insightsError = null;
      if (!resolvedLlm) {
        insightsError = "La IA no está configurada.";
      } else {
        try {
          insights = await withDeadline(resolvedLlm.writeReportInsights(payload), LLM_TIMEOUT_MS);
        } catch {
          insights = CANNED_INSIGHTS;
        }
      }
      res.status(200).json({ ...report, insights, insightsError });
    } catch (error) {
      next(error);
    }
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "No encontrado." });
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

  app.use((error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error.type === "entity.parse.failed") {
      res.status(400).json({ error: "Datos inválidos." });
      return;
    }
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) {
      console.error(`http status=${status} error=${error.name}`);
    }
    const message = error.expose === true ? error.message : "Error interno.";
    res.status(status).json({ error: message });
  });

  return app;
}
