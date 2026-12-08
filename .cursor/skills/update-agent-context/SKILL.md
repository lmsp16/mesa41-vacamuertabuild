---
name: update-agent-context
description: Run after a feature or cross-cutting change to keep Cursor rules and the docs/agent-context index aligned with the codebase. Use when patterns, APIs, or module layout change in a way future agents should know without scanning the repo.
---

# Update agent context

Run this when a change **introduces or alters** something agents would otherwise rediscover by searching (new module convention, new public API shape, new ops contract, new config convention).

## Checklist

1. **Identify the domain** — modules, public APIs, ops/HTTP contracts, config, test conventions.
2. **Rules (`.cursor/rules/*.mdc`)** — Update the smallest accurate section, or add a concise rule with `globs` / apply only where relevant. Prefer under ~50 lines; link to colocated READMEs.
3. **Project TODOs** — Mandatory follow-ups → [`.cursor/PROJECT_TODOS.md`](../../PROJECT_TODOS.md); no scattered TODO tables in READMEs.
4. **LESSONS** — Promote rows with occurrence ≥ 2; set status to `promoted-to-rule` or `promoted-to-CI`.
5. **Hub index** — Update [docs/agent-context/README.md](../../../docs/agent-context/README.md): one line per link, fix broken paths.
6. **Colocated README / CONFIG** — Prefer updating the README next to the code or the product `docs/CONFIG.md` over duplicating detail in the hub.
7. **Do not** bulk-move README bodies into a single mega-doc; keep the hub as **links** only.

## When to skip

- Typo fixes, formatting-only changes, or one-off tweaks with no new pattern.

## When to run

- After finishing a task that touched shared conventions, public contracts, auth boundaries, or test conventions.
