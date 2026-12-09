# How to run Primer Paso

Primer Paso is on `main`. It is a phone web app that checks whether an operator knows the risks of today's job before starting, then shows the contractor who to train.

Pitch narrative: [README.md](../README.md). Setting names: [CONFIG.md](CONFIG.md).

## What is working

The full operator path runs on the laptop and was walked in a browser:

1. **Inicio.** Pick a seeded operator, or type a name and contractor. With the demo settings, one tap (`Empezar: Ramiro Quiroga`) skips that and opens the preselected job.
2. **Tarea.** Three fictional job safety analyses: work at height, mobile-crane lift, hot work.
3. **Riesgos.** Criticality, controls, and a study link per risk. Tapping **Estoy listo** asks the server for questions while that screen is still up.
4. **Quiz.** One question at a time, 20 seconds, large options. The correct answer stays on the server until that question is submitted. A late answer counts as wrong.
5. **Resultado.** The code scores it. Green is 80% or more with no failed critical risk. Yellow is 60–80%. Red is under 60%, or any failed critical risk. The screen shows the risks to review, the study links, and a short text from the model.
6. **Reporte** at `/reporte`. Seeded crews plus anyone who just took the quiz. Averages per risk, who is in red, who to train first, and a recommendation written from those numbers.

The local Qwen model is on. On the izaje job it returned valid questions in 12.6 seconds and feedback in 1.4 seconds. Two of the six questions still come from the written bank. If the model fails, times out, or returns bad JSON, the server retries once and then uses the bank, so the operator still finishes. The app recommends. It does not block the job.

## What is still open

- Gabriela has not signed off the question bank or the traffic-light cutoffs. Those cutoffs are the team's assumption.
- The model text can over-claim. In the Andes report the numbers matched, and the sentence also said three people do all three jobs when one of them did not.
- The timer is built to turn red in the last 5 seconds and to submit an empty answer at 0. That edge was not watched in the browser pass. The main path, answering before the timer, was.
- Voice answers (ElevenLabs) and the yearly score are not built.
- RAG over a company's own procedures, and Face ID, are pitch-only future work.
- Before the room: the model PC on, meeting mode off, hermes-gateway paused, laptop and iPhone on the same network, and a screenshot of a red result in case the network drops.

## How it is built

One Node repo, two npm workspaces, JavaScript only.

| Piece | Role |
|---|---|
| `web/` | React, Vite, Tailwind, Framer Motion. The phone UI. |
| `server/` | Express and zod. Tasks, quiz, scoring, report, model client. |
| `server/data/ats/` | The three fictional job safety analyses. |
| `server/data/bank/` | Backup questions. The correct option lives only here. |
| `server/data/seed/` | 12 fake operators, 2 contractors, planted gaps. |
| `server/data/results.json` | Quizzes from the demo. Gitignored. |
| `server/src/llm.js` | The `openai` client. URL, model, and key come from `.env`. |

The phone talks only to `/api`. In development, Vite on port 5173 proxies that to Express on port 3000. `npm run demo` builds the UI and Express serves it on port 3000 alone.

The model is called in three places: write the questions, write the operator's feedback, write the contractor recommendation. Scoring and the traffic light never go to the model. The primary model is local Qwen through an OpenAI-compatible API on the tailnet. OpenRouter is the backup: change the same three variables, no code change.

## How to run it

From the repo root, with Node 22 or newer:

```powershell
copy .env.example .env
npm install
npm run dev
```

`.env` needs `PORT`, `HOST`, `LLM_BASE_URL`, `LLM_MODEL`, and `LLM_API_KEY`. The example file already has the local model and the one-tap demo (`DEMO_OPERARIO`, `DEMO_CONTRATISTA`, `DEMO_TAREA_ID`). The server refuses to start if the port, host, or model settings are missing. On boot it checks that every study link responds and warms the model. A failed warmup does not stop the server.

Then open:

- On this laptop: `http://localhost:5173`
- On the iPhone: `http://<ip-de-la-laptop>:5173`
- Health check: `http://localhost:3000/api/health`
- Contractor report: `http://localhost:5173/reporte`

For the room, one port:

```powershell
npm run demo
```

That builds `web/` and serves it from Express on `PORT` (3000). Tests:

```powershell
npm test
```
