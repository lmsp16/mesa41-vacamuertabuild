# FRAMEWORK: Agentic coding at Cobaltia (portable)

**Status:** Template `frameworkVersion: 0.5.0` (see [`.cursor/profile.md`](../../.cursor/profile.md)).  
**Objective:** Repeatable delivery with Cursor agents under architect-controlled stack, zones, and quality gates.

## Principles

| Principle | Meaning |
|-----------|---------|
| **Stack is input, not a debate** | Profile defines languages/runtimes once; agents follow it. |
| **Thin product context, fat framework** | Reusable skills/checklists; product adds profile + domain rules. |
| **Three layers of truth** | Rules while coding → CI → explicit `@code-review` artifact. |
| **Separate builder and reviewer** | Implement and review in different chats. |
| **Usage improves the framework** | Misses → `LESSONS.md` → promote into rules/CI. |
| **Zones, not blanket access** | `allowedZones` vs `architectZones`. |

## Delivery workflow

1. **Plan**: `@plan-feature` (no edits).
2. **Build**: `@implement-feature` (minimal diff, allowed zones).
3. **Validate**: profile test/lint/typecheck/dry-run/playwright commands.
4. **Review**: `@code-review` → `docs/reviews/REVIEW-*.md`; **BLOCKED** on FAIL.
5. **Retro**: `@session-retro` → log/promote lessons.

**Habit:** No PR without a review artifact and green applicable checks. Fresh chat for review so the agent does not defend its own code.

## Layer cake

| Layer | Catches |
|-------|---------|
| Rules while coding | Stack lock, path boundaries, secrets |
| CI / scripts | Tests, lint, secret scanners |
| Review skill | Domain edge cases, operability |
| Architect | Integration truth, new deps, deploy |

When the review agent misses something twice, add a **deterministic** check, not only more prose.

## Improving over time

| Signal | Action |
|--------|--------|
| Defect in prod | New FAIL in profile checklist |
| False positive every PR | Downgrade to WARN or remove |
| Agent approves bad pattern | CI rule or boundary in profile |
| Second product same stack | Keep shared harness in this framework repo |

## Changelog

| Date | Change |
|------|--------|
| 2026-09-15 | `frameworkVersion: 0.5.0`: implement-feature git hygiene; document `@consice-output`. |
| 2026-07-26 | Portable company harness (`frameworkVersion: 0.4.0`); project/stack agnostic. |
