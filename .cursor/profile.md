# Profile: Primer Paso

frameworkVersion: 0.5.0
profileName: primer-paso-node-react

Plan: [`context/plan-primer-paso.md`](../context/plan-primer-paso.md). Decisions: [`context/decisiones.md`](../context/decisiones.md).

## Commands

The npm scripts are created in Task 1 of the plan. Until `package.json` exists, agents skip these.

| Key | Command |
|-----|---------|
| `testCmd` | `npm test` |
| `lintCmd` | |
| `typecheckCmd` | |
| `dryRunCmd` | |
| `playwrightCmd` | |

JavaScript project with no lint or typecheck for the hackathon. Add them here if the team sets them up.

## Zones

### `allowedZones` (default developer / agent edits)

- `web/**`
- `server/**`
- `docs/plans/**`, `docs/reviews/**`, `docs/uat/**`
- `README.md`, `.env.example`, `docs/CONFIG.md`

### `architectZones` (explicit approval required, architect: Lucas)

- `package.json` dependencies (any new dependency outside the stack table)
- `server/src/llm.js` endpoints and model configuration
- New outbound integrations (ElevenLabs, OpenRouter, any other API)
- `.cursor/**`, `AGENTS.md`
- `context/**` (planning documents and decisions)

### Never edit / never commit (operational)

- `.env`, secrets, API keys (ElevenLabs, OpenRouter)
- `server/data/results.json` (runtime results of the demo)
- Real company data: all ATS, operators, and results are synthetic

## Forbidden

- Languages other than JavaScript (no TypeScript, no Python in the app) without architect approval.
- Dependencies outside the stack table without architect approval.
- Sending the correct answer of a question to the client before the operator answers (decision P19).
- Letting the LLM compute scores or report numbers; the code computes them (decision P18).
- Hardcoding the local model URL; it lives in `.env` (decision P22).

## Stack

| Layer | Choice |
|-------|--------|
| Runtime | Node.js, JavaScript (ES modules) |
| App layout | npm workspaces: `web/` (Vite + React + Tailwind + Framer Motion) and `server/` (Express + zod) |
| LLM client | `openai` npm package against an OpenAI-compatible API (local Qwen via llama-swap; OpenRouter as backup) |
| Data | JSON files in `server/data/` (ATS, question bank, seed results) |
| Tests | Vitest in both workspaces, supertest for the server |

## Objectives (every change)

1. **Works**: meets requirements; run profile commands that apply.
2. **Best practices**: profile zones, existing patterns, [`.cursor/checklists/review.md`](checklists/review.md).
3. **Security**: [`.cursor/checklists/security.md`](checklists/security.md).
