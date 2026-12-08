---
name: session-retro
description: End every feature or bugfix task by logging misses to LESSONS.md and promoting repeats into rules, checklists, or CI.
---

# Session retro

Run at the **end** of every feature, bugfix, or review follow-up (also after `@implement-feature` definition of done).

## Steps

1. **List misses from this session** — wrong assumption, ignored rule, review FAIL, flaky command, rediscovered pattern that should have been in context.
2. **Update [`.cursor/LESSONS.md`](../../LESSONS.md)**:
   - New miss → append a row (`status: logged`, occurrences `1`).
   - Same miss as an existing row → increment **Occurrences**.
3. **Promote when occurrences ≥ 2** (or immediately if the miss is a security FAIL):
   - Prefer a **deterministic** check (lint/script/CI) when the failure is mechanical.
   - Otherwise edit the **smallest** accurate section of a rule or checklist — never append walls of prose.
   - Set the lesson status to `promoted-to-rule` or `promoted-to-CI`.
4. **If agent context changed** (new contract, module layout, or promoted rule), run or note `@update-agent-context`.
5. Summarize for the user: what was logged, what was promoted (if anything).

## Do not

- Skip retro because the task “felt fine” — empty list is an acceptable outcome; still confirm you checked.
- Duplicate long explanations already in colocated READMEs; link instead.
- Touch `architectZones` solely to promote a lesson without approval.
