# Lessons log (self-correcting loop)

Append-only. Agents and developers log misses at end of a task via `@session-retro`.  
**Promotion rule:** occurrence ≥ 2 → update the smallest accurate rule/checklist section, or add a deterministic check (script/CI), then set status to `promoted-to-rule` or `promoted-to-CI`.

| Date | Category | What was missed | Root cause | Occurrences | Status |
|------|----------|-----------------|------------|-------------|--------|
| 2026-07-26 | requirements | Planned framework cleanup as HEAD rollback instead of standardizing the intentional product-harness copy | Assumed deleted files were accidental drift | 1 | logged |
| 2026-12-09 | best-practice | Report screen crashed on the first HSE render because `data` was still null while `loading` was already false | The role effect clears loading before the next effect starts the request; the render must treat missing data as loading | 1 | logged |

Categories: `requirements` | `best-practice` | `security` | `tooling`

Status: `logged` | `promoted-to-rule` | `promoted-to-CI`

## How to append

Add a new row (or increment **Occurrences** on an existing matching row). Never delete history; mark promoted rows instead of removing them.
