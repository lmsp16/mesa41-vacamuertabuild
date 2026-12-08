# Primer Paso

El primer paso de la tarea es demostrar que la conocés.

Web mobile-first para Vaca Muerta Build. Plan: [context/plan-primer-paso.md](context/plan-primer-paso.md). Decisiones: [context/decisiones.md](context/decisiones.md). Variables: [docs/CONFIG.md](docs/CONFIG.md).

Agent workflow: [AGENTS.md](AGENTS.md).

## Run

```powershell
copy .env.example .env
npm install
npm run dev
```

- UI: `http://<ip-de-la-laptop>:5173` (Vite on `0.0.0.0`)
- API: `http://<ip-de-la-laptop>:3000` (`GET /api/health`)

`npm run demo` builds `web/` and serves that build from Express on `PORT` (one port).

`npm test` runs Vitest in `web/` and `server/`.
