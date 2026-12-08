---
name: code-review
description: Read-only review in a new chat. Writes docs/reviews/REVIEW-<id>.md.
disable-model-invocation: true
---

# Code review

1. Read [`.cursor/profile.md`](../../profile.md). Diff `main...HEAD` (or user-named scope). Run profile commands if set.
2. Score every applicable line in:
   - [`.cursor/checklists/review.md`](../../checklists/review.md)
   - [`.cursor/checklists/security.md`](../../checklists/security.md)
   Mark **PASS | WARN | FAIL** + file location. Skip N/A sections.
3. Write `docs/reviews/REVIEW-<id>.md` from [docs/reviews/REVIEW-TEMPLATE.md](../../../docs/reviews/REVIEW-TEMPLATE.md):

```
status: PASS | WARN | BLOCKED
blockers:
warns:
files:
```

**BLOCKED** on any FAIL. Do not edit application code in this chat.

4. If a FAIL category matches an existing [`.cursor/LESSONS.md`](../../LESSONS.md) row, note it for `@session-retro` (increment / promote). If new, instruct the next session to log it.
5. After BLOCKED: user opens a new build chat; fix **only** listed blockers, then re-run this skill.
