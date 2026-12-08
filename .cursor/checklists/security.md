# Security checklist — PASS | WARN | FAIL + location (skip N/A sections)

## Secrets and config

- [ ] No credentials, tokens, or production values in the diff
- [ ] New settings documented by **name** in the product `docs/CONFIG.md`
- [ ] `.env` / runtime state folders remain untracked

## PII / sensitive data

- [ ] Personal or sensitive data not dumped to unstructured logs or third-party telemetry
- [ ] Review artifacts and fixtures use synthetic data only
- [ ] Exports and dashboards do not widen access beyond intended operators

## Authz and privileged actions

- [ ] Privileged / admin endpoints require the documented auth pattern
- [ ] Bind host/port and network exposure are safe for the environment
- [ ] Idempotency keys / operation ids followed when the contract requires them

## Outbound side effects

- [ ] Product safety gates (rate limits, allowlists, business hours, etc.) still block unsafe live actions when incomplete
- [ ] Test / redirect / dry-run modes cannot silently become production without an env flip
- [ ] Third-party API secrets only from env; failures fail closed or degrade safely (no secret echo)

## Data integrity

- [ ] Writes are consistent with claimed success outcomes
- [ ] Concurrent / overlapping job guards still prevent unsafe double execution when required
