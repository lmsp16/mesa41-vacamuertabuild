# Review — PASS | WARN | FAIL + location (skip N/A sections)

## Core

- [ ] Scoped diff; branch from default (`main` / `master` as configured); no drive-by refactors
- [ ] Tests for changed behavior; run `testCmd` / `typecheckCmd` / `lintCmd` / `dryRunCmd` / `playwrightCmd` when set
- [ ] No secrets or production values in the diff
- [ ] Edits stay in `allowedZones` (or explicit approval for `architectZones`)
- [ ] Mandatory deferred work registered in `.cursor/PROJECT_TODOS.md` (or none)

## API / HTTP (if public routes or contracts changed)

- [ ] Request/response shapes remain coherent with docs / OpenAPI when present
- [ ] Auth on privileged endpoints preserved; no weakened defaults in committed code
- [ ] Errors are explicit and actionable (no silent swallow)

## Data (if persistence, migrations, or ledgers changed)

- [ ] Idempotency / uniqueness guarantees preserved where the product requires them
- [ ] Migrations or schema changes are safe and documented
- [ ] No production data or PII in fixtures unless synthetic and intentional

## UI (if user-facing UI changed)

- [ ] Profile `playwrightCmd` / UAT evidence when set and applicable
- [ ] No drive-by visual refactors outside scope
- [ ] Accessibility / keyboard basics not regressed for touched flows
