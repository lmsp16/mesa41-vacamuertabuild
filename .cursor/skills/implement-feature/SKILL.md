---
name: implement-feature
description: Build in a new Agent chat after approved plan. Not plan or review chat.
disable-model-invocation: true
---

# Implement feature

1. Read [`.cursor/profile.md`](../../profile.md) and any `docs/plans/PLAN-<id>.md`.
2. `git checkout main && git pull && git checkout -b feature/<id>-<slug>` (or current project default branch if not `main`). If checkout/pull is blocked by a dirty tree, **stash or commit unrelated WIP first** — do not silently branch from another feature tip without telling the user (note base divergence in the PR).
3. Implement only in `allowedZones` unless the user explicitly approved an `architectZones` edit.
4. Tests for changed behavior; prefer `dryRunCmd` / test harnesses over live side effects when validating risky paths.
5. Run profile commands that apply: `testCmd`, `lintCmd`, `typecheckCmd`, `dryRunCmd`, `playwrightCmd`.
6. Self-check [`.cursor/checklists/security.md`](../../checklists/security.md) for touched paths.
7. Update [`.cursor/PROJECT_TODOS.md`](../../PROJECT_TODOS.md) if you defer mandatory follow-ups.
8. When committing and excluding unrelated paths: `git restore --staged -- <path>` only — **never** `git restore --worktree` (discards uncommitted local edits).

## Definition of done

- [ ] Requirements met (acceptance criteria from the plan).
- [ ] Tests pass; dry-run / harness used when risky side-effect paths changed.
- [ ] Profile commands green for the change.
- [ ] Security checklist self-pass (or N/A sections noted).
- [ ] End the task with `@session-retro` (log misses; promote repeats).

User starts a **new chat** for `@code-review`. Do not review in this chat.
