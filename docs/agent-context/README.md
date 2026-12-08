# Agent and contributor index

Single entry point for **Cursor rules**, skills, and key docs. Colocated docs stay next to their code; this file only links.

## Cobaltia harness (`.cursor/`)

| Artifact | What it covers |
|----------|----------------|
| [`profile.md`](../../.cursor/profile.md) | Stack lock, commands, zones, `frameworkVersion` |
| [`LESSONS.md`](../../.cursor/LESSONS.md) | Self-correcting loop; promote via `@session-retro` |
| [`PROJECT_TODOS.md`](../../.cursor/PROJECT_TODOS.md) | Canonical must-do technical backlog |
| [`checklists/review.md`](../../.cursor/checklists/review.md) | Core review PASS/WARN/FAIL |
| [`checklists/security.md`](../../.cursor/checklists/security.md) | Secrets, PII, authz, outbound safety |
| [`framework.md`](framework.md) | Portable Cobaltia agentic-coding framework |

### Skills (`@name`)

| Skill | Role |
|-------|------|
| [`plan-feature`](../../.cursor/skills/plan-feature/SKILL.md) | Plan mode; no source edits |
| [`implement-feature`](../../.cursor/skills/implement-feature/SKILL.md) | Build after approved plan |
| [`code-review`](../../.cursor/skills/code-review/SKILL.md) | Read-only; writes `docs/reviews/REVIEW-<id>.md` |
| [`session-retro`](../../.cursor/skills/session-retro/SKILL.md) | End of task: log/promote lessons |
| [`update-agent-context`](../../.cursor/skills/update-agent-context/SKILL.md) | Keep rules + this hub aligned |
| [`consice-output`](../../.cursor/skills/consice-output/SKILL.md) | Concise human-facing replies and docs (no AI slop) |

### Cursor rules

| File | What it covers |
|------|----------------|
| [`cobaltia.mdc`](../../.cursor/rules/cobaltia.mdc) | Always-on Plan→Build→Validate→Review→Retro |
| [`project-followups-todos-always.mdc`](../../.cursor/rules/project-followups-todos-always.mdc) | When to update `PROJECT_TODOS.md` |
| [`config-and-secrets-always.mdc`](../../.cursor/rules/config-and-secrets-always.mdc) | No secrets in git |

Product repos may add domain rules under `.cursor/rules/` after init.

Workflow: [`docs/plans/`](../plans/), [`docs/reviews/`](../reviews/) ([REVIEW-TEMPLATE.md](../reviews/REVIEW-TEMPLATE.md)). Env setting names live in the product `docs/CONFIG.md` (create after init; not part of this template).

## Product docs (link your repo’s real paths)

| Doc | Scope |
|-----|--------|
| Root `README.md` | Operator overview, FAQ |
| `docs/CONFIG.md` | Env setting **names** and purpose |
| Other runbooks / OpenAPI | As your product defines |

## Optional workflow

After cross-cutting changes: `@update-agent-context`. End features/bugfixes: `@session-retro`. For human-facing docs and replies: `@consice-output`.
