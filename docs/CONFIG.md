# Config

Setting names only. Values live in `.env` (copy from `.env.example`). Do not commit `.env`.

| Name | Purpose |
|------|---------|
| `PORT` | TCP port for the Express API. In dev, Vite proxies `/api` to `127.0.0.1` on this port. |
| `HOST` | Bind address. `0.0.0.0` so the iPhone on the same network can open the laptop. |
| `LLM_BASE_URL` | OpenAI-compatible base URL. Local Qwen, or OpenRouter when the local model is not good enough. |
| `LLM_MODEL` | Model id sent to that API. |
| `LLM_API_KEY` | API key. The local llama-swap server uses the literal `local` (not a real secret). |
| `QUESTION_MS` | Milliseconds allowed for each quiz question. Optional. When unset or empty, the server uses 20000. Must be an integer greater than or equal to 1000. |
| `DEMO_OPERARIO` | Name filled by the one-tap demo start. Empty hides that button. |
| `DEMO_CONTRATISTA` | Contratista filled by the one-tap demo start. Use one of the two seed contratistas. Empty hides that button. |
| `DEMO_TAREA_ID` | Task id opened by the one-tap demo start, skipping the task list. Empty hides that button. |

`npm run dev` and `npm run start` load the repo-root `.env` with Node `--env-file-if-exists`. The web app does not receive these values: none use the `VITE_` prefix.

`npm run draft -- <tareaId> [count]` asks the model for 15 to 20 draft questions (default 18) and appends the valid ones to `server/data/bank/<tareaId>.json`. It uses the same `LLM_*` settings. Count outside 15–20 is rejected.

## Routes

| Method and path | Purpose |
|---|---|
| `POST /api/quiz` | Starts a quiz from approved bank questions only. The correct option stays on the server. |
| `POST /api/answer` | Grades one answer. The last answer includes `puntaje` and `semaforo` without waiting for the model. |
| `GET /api/result/:quizId` | Score, light and risks to review. Does not wait for the model. |
| `GET /api/result/:quizId/feedback` | AI feedback, or a fixed Spanish text for that light after 8 seconds or on error. |
| `GET /api/report` | Contractor report. The insight waits at most 8 seconds, then a fixed Spanish text. |
| `GET /api/sme/bank/:tareaId` | Full question bank for HSE review, including the correct option and `fuenteAts`. |
| `PATCH /api/sme/bank/:tareaId/:preguntaId` | Updates `status`, `critica`, `enunciado`, `opciones` and `explicacion`, then reloads that bank. |
| `/sme` | HSE SME review screen. |
| `/reporte` | Contractor report screen. |

`npm run draft -- <tareaId> [count]` asks the model for 15 to 20 draft questions (default 18) and appends the valid ones to `server/data/bank/<tareaId>.json`. It uses the same `LLM_*` settings. Count outside 15–20 is rejected.

## Routes

| Method and path | Purpose |
|---|---|
| `POST /api/quiz` | Starts a quiz from approved bank questions only. The correct option stays on the server. |
| `POST /api/answer` | Grades one answer. The last answer includes `puntaje` and `semaforo` without waiting for the model. |
| `GET /api/result/:quizId` | Score, light and risks to review. Does not wait for the model. |
| `GET /api/result/:quizId/feedback` | AI feedback, or a fixed Spanish text for that light after 8 seconds or on error. |
| `GET /api/report` | Contractor report. The insight waits at most 8 seconds, then a fixed Spanish text. |
| `GET /api/sme/bank/:tareaId` | Full question bank for HSE review, including the correct option and `fuenteAts`. |
| `PATCH /api/sme/bank/:tareaId/:preguntaId` | Updates `status`, `critica`, `enunciado`, `opciones` and `explicacion`, then reloads that bank. |
| `/sme` | HSE SME review screen. |
| `/reporte` | Contractor report screen. |
