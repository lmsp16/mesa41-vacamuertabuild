---
name: plan-feature
description: Plan in Plan mode before @implement-feature. No source edits.
---

# Plan feature

1. Read [`.cursor/profile.md`](../../profile.md) (zones, commands, objectives).
2. Scan [`.cursor/PROJECT_TODOS.md`](../../PROJECT_TODOS.md) and [`.cursor/LESSONS.md`](../../LESSONS.md) for known traps in the touched area.
3. Explore the repo: scope, existing patterns, tests, and public contracts.
4. Output:
   - **Goal** and acceptance criteria (what `@code-review` will verify).
   - **In / out of scope** files and zones (`allowedZones` vs `architectZones`).
   - **Risks** (secrets exposure, zone violations, missing tests, breaking public APIs, unsafe privileged actions, PII in logs).
   - **Test approach** (profile `testCmd` / `dryRunCmd` / `playwrightCmd` when set and applicable).
5. Optional: write `docs/plans/PLAN-<id>.md`.
6. Wait for user approval. **Do not implement or review here.**
