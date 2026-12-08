# Config

Setting names only. Values live in `.env` (copy from `.env.example`). Do not commit `.env`.

| Name | Purpose |
|------|---------|
| `PORT` | TCP port for the Express API. In dev, Vite proxies `/api` to `127.0.0.1` on this port. |
| `HOST` | Bind address. `0.0.0.0` so the iPhone on the same network can open the laptop. |
| `LLM_BASE_URL` | OpenAI-compatible base URL. Local Qwen, or OpenRouter when the local model is not good enough. |
| `LLM_MODEL` | Model id sent to that API. |
| `LLM_API_KEY` | API key. The local llama-swap server uses the literal `local` (not a real secret). |

`npm run dev` and `npm run start` load the repo-root `.env` with Node `--env-file-if-exists`. The web app does not receive these values: none use the `VITE_` prefix.
