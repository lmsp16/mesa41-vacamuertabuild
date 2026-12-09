# Project TODOs (canonical backlog)

**Single source of truth** for follow-up work that **must** be done for **performance**, **security**, **reusability**, or **best practices**. Product backlog stays in your issue tracker.

| Maintainer | Cursor agents and developers, per [project-followups-todos-always.mdc](rules/project-followups-todos-always.mdc) |
|------------|------------------------------------------------------------------------------------------------------------------|

## When to add a row

Add or update a row when implementation **defers** something still **required** for production quality—not optional ideas.

## Entry format

| ID | Area | Category | Must-do | Context / files |
|----|------|----------|---------|-----------------|

- **ID:** product-chosen prefixes (e.g. `GEN-*`, `API-*`, `UI-*`) — define conventions in the product profile or domain rules
- **Category:** `Performance` | `Security` | `Reusability` | `Best practices` | `Other`

---

## Cross-cutting

| ID | Area | Category | Must-do | Context / files |
|----|------|----------|---------|-----------------|
| PP-2 | Primer Paso | Security | The Operario / HSE SME switch only hides other people's data in the browser. `GET /api/report`, `GET /api/operarios`, `GET /api/sme/bank/:tareaId`, `POST /api/sme/bank/:tareaId/drafts` and `PATCH /api/sme/bank/:tareaId/:preguntaId` still have no auth. Enforce the role on the server before any real deployment. | `web/src/role.js`, `web/src/Sme.jsx`, `server/src/app.js`, `server/src/bankService.js` |

## Primer Paso

| ID | Area | Category | Must-do | Context / files |
|----|------|----------|---------|-----------------|
| PP-1 | Operator flow | Best practices | Do not let the worker choose the task. The app should assign today's job from the ATS / work permit. The current list is only for the demo. | `web/src/App.jsx`, `web/src/screens.jsx` (`Tareas`) |

---

## Done / archived

*(move completed must-dos here with date)*

## Changelog

- **2026-07-26** — Cobaltia harness template (`frameworkVersion: 0.4.0`).
