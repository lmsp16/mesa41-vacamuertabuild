# Cobaltia agentic framework

Cursor guardrails for **product repos**: plan → build (new chat) → validate → review (new chat) → retro. This repository is the **template**; copy it into each app repo with `init.ps1`.

---

## Design principles (keep when extending)

| Principle | Meaning |
|-----------|---------|
| **Stupid simple** | Few files, few words. If it is repeated in two places, delete one. |
| **One source of truth** | Policy in `.cursor/rules/`. Steps in skills. Review items in checklists only. Humans read this file. |
| **Separate chats** | Plan, build, and review are different invocations so the agent does not defend its own code. |
| **Profile drives stack** | Languages, commands, and zones live in `.cursor/profile.md`: not hardcoded in skills. |
| **Zones over trust** | `allowedZones` / `architectZones` document who may touch what. |
| **Artifacts over chat** | Plans and reviews live under `docs/` so the next chat can `@` them. |
| **Usage improves the framework** | Misses → `LESSONS.md` → promote into rules/checklists/CI. |

Do **not** put product domain rules or env catalogs in this framework repo. Products add those after init. Bump `frameworkVersion` in `profile.md` and note changes in `CHANGELOG.md`.

---

## What gets copied

`scripts/init.ps1` copies into the **product repo**:

- `.cursor/` (rules, skills, checklists, profile template, LESSONS, PROJECT_TODOS)
- `AGENTS.md` (this file)
- `README.md` (one-line link to this file)
- `docs/plans/`, `docs/reviews/`, `docs/uat/`, `docs/agent-context/` (stubs + hub)

```powershell
.\scripts\init.ps1 -TargetPath C:\path\to\your-app-repo
```

Re-run init to upgrade the bundle; existing `.cursor` is renamed to `.cursor.bak`. Merge custom `profile.md`, domain rules, and `LESSONS.md` / `PROJECT_TODOS.md` from the backup by hand.

Commit `.cursor/`, `AGENTS.md`, and filled `profile.md` in the product repo so the whole team gets the same guardrails.

---

## Configure `.cursor/profile.md`

Architect fills this **once per product repo** after init:

| Field | Purpose |
|-------|---------|
| `frameworkVersion` | Match `CHANGELOG.md` in this framework repo after upgrades |
| `profileName` | Short label (e.g. `node-api`, `static-site`) |
| `testCmd` / `lintCmd` / `typecheckCmd` / `dryRunCmd` / `playwrightCmd` | Shell commands agents run when set |
| `allowedZones` | Paths developers and agents may edit |
| `architectZones` | Integration/infra paths: no agent edits without approval |
| `forbiddenLanguages` / `forbiddenDeps` | Optional; uncomment when needed |

Empty commands mean agents skip that step until you set them. Align zones with your real folder layout. Add a short stack table in the product profile if agents need a stack lock.

---

## Daily workflow (product repo)

| Step | Cursor mode | Invoke | Done when |
|------|-------------|--------|-----------|
| 1. Plan | **Plan** | `@plan-feature` | User approved scope; optional `docs/plans/PLAN-<id>.md` |
| 2. Build | **Agent** (new chat) | `@implement-feature` | Tests pass; branch `feature/<id>-<slug>` from default |
| 3. Validate |: | Profile commands | Applicable `testCmd` / `lintCmd` / etc. green |
| 4. Review | **Agent** (new chat) | `@code-review` | `docs/reviews/REVIEW-<id>.md` written |
| 5. Retro | **Agent** | `@session-retro` | Misses logged / promoted in `LESSONS.md` |
| 6. PR |: | Human | Review not `BLOCKED`; CI green |

**New chat** for build and review is required: not optional.

### Artifacts

| Path | When |
|------|------|
| `docs/plans/PLAN-<id>.md` | Large or risky work |
| `docs/reviews/REVIEW-<id>.md` | Every review (`PASS` / `WARN` / `BLOCKED`) |
| `docs/uat/` | UI / manual UAT evidence when relevant |
| `.cursor/PROJECT_TODOS.md` | Mandatory deferred technical follow-ups |
| Product `docs/CONFIG.md` | Env setting **names** (product-owned; not in this template) |

### After `BLOCKED`

Open a **new** build chat. `@docs/reviews/REVIEW-<id>.md`. Fix only listed blockers. Re-run `@code-review` in another new chat.

---

## Team rules and the developer flow (0.5.0)

Two roles. The **developer** codes with Cursor on their own machine, in the SAFE lane, and opens PRs and Issues. The **architect** owns the ARCHITECT lane, codes with Orca, and reviews and merges.

| Path | What it is |
|------|------------|
| `rules/AGENTS.md` | Global team rules: roles, lanes, forbidden list, patient data. No repo names |
| `rules/repos/<repo>.md` | Rules for one repo: stack, tests, SAFE and ARCHITECT paths, safeguards |
| `rules/repos/examples/` | Real filled tickets for one repo |
| `scripts/gen-rules.py` | Makes `.cursor/rules/*.mdc`, `.kiro/steering/*.md`, `AGENTS.md`, and `CLAUDE.md`. `--repo` joins global + repo rules. `--check` fails if stale |
| `rules/generated/`, `rules/generated-repos/` | Proof runs. Keep them in sync with `--check` |
| `docs/developer/DEVELOPER-CURSOR-SETUP.md` | Developer setup (Cursor) |
| `docs/developer/ARCHITECT-ORCA-SETUP.md` | Architect setup (Orca, Agent Permissions: Manual) |
| `docs/developer/HOW-THE-DEVELOPER-WORKS.md` | One-page flow: SAFE ticket, Cursor, tests, PR on GitHub, review bot, architect |
| `docs/developer/DEFINITION-OF-DONE.md` | Checklist for every PR (300 lines / 10 files, local gitleaks) |
| `docs/developer/TICKET-TEMPLATE.md` | Ticket template |
| `docs/developer/DECISIONS.md` | Decisions for this pack |
| `.github/pull_request_template.md` | PR template with the Definition of Done |
| `.github/ISSUE_TEMPLATE/stuck.md` | "Stuck" issue to the architect |

For one product repo:

```bash
python3 scripts/gen-rules.py --out <product-repo> --repo <repo>
python3 scripts/gen-rules.py --out <product-repo> --repo <repo> --check
```

This writes the repo `AGENTS.md`. If the repo already has its own `AGENTS.md`, move its rules into `rules/repos/<repo>.md` first.
`init.ps1` does not run the generator yet. Changes to product repos are ARCHITECT lane.

---

## Layout (framework repo)

```
AGENTS.md
README.md
CHANGELOG.md
scripts/init.ps1
scripts/gen-rules.py
rules/
  AGENTS.md                  <- global team rules
  README.md
  repos/                     <- one rules file per repo
  generated/
  generated-repos/
.github/
  pull_request_template.md
  ISSUE_TEMPLATE/stuck.md
.cursor/
  profile.md                 <- blank template; fill per product
  LESSONS.md
  PROJECT_TODOS.md
  mcp.json                   <- optional MCP stub
  rules/
    cobaltia.mdc
    config-and-secrets-always.mdc
    project-followups-todos-always.mdc
    (product adds domain-*.mdc after init)
  checklists/
    review.md
    security.md
  skills/
    plan-feature/
    implement-feature/
    code-review/
    session-retro/
    update-agent-context/
    consice-output/
docs/
  agent-context/             <- hub + portable framework notes
  developer/                 <- setups, flow, DoD, ticket template, decisions
  plans/
  reviews/
  uat/
```

---

## Maintaining this framework repo

1. Change rules, skills, or checklists here: keep them **project- and stack-agnostic**.
2. Bump `frameworkVersion` in `.cursor/profile.md` and add a `CHANGELOG.md` entry.
3. Re-run `init.ps1` on product repos (or copy changed files manually).
4. Prefer **CI and path rules** over new markdown when something fails in prod twice.

**Product-owned (do not add to this template):** domain rules, filled stack profile, `docs/CONFIG.md`, application code.

---

## Version

See [CHANGELOG.md](CHANGELOG.md). Current template: **0.5.0**.
