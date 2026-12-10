---
gse:
  type: design
  sprint: 1
  branch: gse/sprint-01/feat/mvp
  traces:
    derives_from: [TASK-001, TASK-002, REQ-001, REQ-002, REQ-003, REQ-004, REQ-101]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-101]
    tested_by: [TST-001, TST-002, TST-003, TST-004, TST-005, TST-006, TST-007, TST-008]
    decided_by: [DEC-002, DEC-003]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 1

## Architecture Overview

_Carried over sprint to sprint._

Streak is a single TypeScript app on the course stack (see `STACK.md`):

- **Client** — a React single-page app built by Vite (`src/`). It talks to the server **only** through
  `src/api.ts`. The page lists habits with their current streak and a per-habit "Check today" control,
  plus a form to add a habit.
- **Server** — one Node/Express process (`server/`). It serves the JSON API under `/api/` and, in
  production, the built client from `dist/client`. In development it uses Vite middleware.
- **Storage** — a single SQLite database built into Node (`node:sqlite`), one file under `DATA_DIR`
  (`./data` on the laptop, `/data` in the container). No second service, no database server.

The streak logic is isolated in a **pure module** (`server/streak.ts`) with no I/O, so it can be unit
tested at its boundaries and reused by the API and the test suite.

## Design Decisions

_Per sprint — not carried to the next sprint._

### DES-001 — `habits` + `checks` tables in one SQLite file

- **Context:** REQ-004 requires habits and their checks to persist across a reload/restart.
- **Options Considered:**
  1. Two tables `habits` and `checks` in SQLite — normalised, checks reference a habit, SQL aggregates.
  2. One table storing habits with a serialised list of dates — fewer tables, harder to query/aggregate.
- **Decision:** Two tables — `habits` and `checks`.
- **Rationale:** a normalised model matches the domain (habits have many checks) and keeps the check
  idempotency enforceable at the database level.
- **Trade-offs:** one join/extra query per habit when listing; accepted (see DES-004).
- **Implements:** REQ-001, REQ-002, REQ-004
- **Status:** accepted

### DES-002 — Trim and validate the name server-side (1–50)

- **Context:** REQ-001 requires a name of 1–50 characters, refused otherwise.
- **Options Considered:**
  1. Validate in the API route and return `400 { error }` — single source of truth, testable.
  2. Validate only in the browser — faster feedback but bypassable and untestable server-side.
- **Decision:** Validate (and trim) in the route; the browser may add cosmetics later.
- **Rationale:** the server is the authority; `STACK.md` mandates `400 { error }` on bad input.
- **Trade-offs:** none material.
- **Implements:** REQ-001
- **Status:** accepted

### DES-003 — Idempotent check-off via a composite primary key

- **Context:** REQ-002 requires that checking the same day twice records no second check.
- **Options Considered:**
  1. `checks(habit_id, date)` with `PRIMARY KEY (habit_id, date)` + `INSERT OR IGNORE` — the database
     enforces "one check per habit per day".
  2. An application-level "if exists then skip" — race-prone and duplicated logic.
- **Decision:** Composite primary key + `INSERT OR IGNORE`.
- **Rationale:** the invariant lives in the schema; a repeated check is a no-op by construction.
- **Trade-offs:** an auto-increment `id` on `checks` is not available (not needed).
- **Implements:** REQ-002, REQ-004
- **Status:** accepted

### DES-004 — Pure `streak()` module on local-day granularity

- **Context:** REQ-003 and REQ-101 need a correct, fast, testable streak computation.
- **Options Considered:**
  1. A pure function `streak(checkedDates: string[], today: string): number` walking back from today.
  2. A SQL query counting consecutive days — harder to express portably and to unit test.
- **Decision:** A pure function over date strings (`YYYY-MM-DD`), walking back one local day at a time
  while the day is present in the set of checked dates.
- **Rationale:** pure → fast (a set lookup per day), no timezone surprises (built from local components),
  and directly unit-testable at the empty / 1 / 2 / gap boundaries.
- **Trade-offs:** the walk is O(streak length); bounded and cheap for a habit tracker.
- **Implements:** REQ-003, REQ-101
- **Status:** accepted

## Component Diagram

_Carried over sprint to sprint._

```
src/App.tsx ──► src/api.ts ──(HTTP /api)──► server/app.ts ──► server/db.ts ──► node:sqlite
                                                   │
                                                   └──► server/streak.ts   (pure)
server/index.ts ──► server/app.ts (starts the process, serves dist/client in production)
```

## Interface Contracts

_Carried over sprint to sprint._

### Interface: Habits JSON API

- **Provider:** `server/app.ts`
- **Consumer:** `src/api.ts`
- **Contract:**
  - `GET /api/habits` → `200` `Habit[]` — every habit with its current streak and whether it is done today.
  - `POST /api/habits` — body `{ name: string }` → `201` `Habit` (name trimmed), or `400 { error }` when the
    name is not 1–50 characters after trimming.
  - `POST /api/habits/:id/check` → `200` `Habit` (today recorded; idempotent), or `404 { error }` when the id
    is unknown.
  - `GET /api/health` → `200 { status: "ok" }` (deployment health check).
  - **Invariants:** `Habit = { id: number; name: string; streak: number; doneToday: boolean }`;
    `streak ≥ 0`; `doneToday` true iff today is among the habit's checks.
  - **Errors:** every refusal is a JSON object `{ error: string }`.

### Interface: streak()

- **Provider:** `server/streak.ts`
- **Consumer:** `server/db.ts`, tests
- **Contract:**
  - Input: `checkedDates: string[]` (local `YYYY-MM-DD`), `today: string` (local `YYYY-MM-DD`).
  - Output: `number` — count of consecutive days ending at `today` present in `checkedDates`.
  - Errors: none; pure, total function.
  - Invariants: returns `0` when `today` is absent; ignores duplicates; ignores out-of-range dates.

## Data Model

_Carried over sprint to sprint._

| Entity  | Key Fields                                   | Relationships                         |
|---------|----------------------------------------------|---------------------------------------|
| habits  | `id INTEGER PRIMARY KEY AUTOINCREMENT`, `name TEXT NOT NULL` | one habit has 0..n checks |
| checks  | `habit_id INTEGER NOT NULL`, `date TEXT NOT NULL`, `PRIMARY KEY (habit_id, date)` | each check belongs to one habit; at most one check per habit per calendar day |

```sql
CREATE TABLE IF NOT EXISTS habits (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS checks (
  habit_id INTEGER NOT NULL,
  date     TEXT NOT NULL,
  PRIMARY KEY (habit_id, date)
);
```

`date` is a local calendar day `YYYY-MM-DD` string (lexicographically comparable). The composite primary
key makes a same-day double check idempotent (`INSERT OR IGNORE`).

## Shared State

_Carried over sprint to sprint._

| Name              | Scope (components)          | Mechanism                          | Rationale                                                   | Traces           |
|-------------------|-----------------------------|------------------------------------|-------------------------------------------------------------|------------------|
| Database          | server/app.ts → server/db.ts | one SQLite file under `DATA_DIR`   | single source of truth, survives reload/restart (REQ-004)    | REQ-004, DES-001 |
| Server "today"    | server/app.ts → server/db.ts/streak | `today()` helper (server-local date) | one definition of "today" per request (DEC-003)           | REQ-002, DEC-003 |

## Technology Choices

_Carried over sprint to sprint._

| Area          | Choice                       | Rationale                                        | Alternatives Considered          |
|---------------|------------------------------|--------------------------------------------------|----------------------------------|
| UI            | React + Vite                 | course stack; rich UI for a later heatmap        | plain DOM (rejected: stack)      |
| Server        | Node + Express 5             | course stack; JSON API under `/api/`             | Fastify (rejected: stack)        |
| Storage       | `node:sqlite` (built-in)     | no native module, runs on ARM64, zero config     | better-sqlite3 (native), Postgres |
| Language      | TypeScript (strict)          | typed contracts across client/server             | JavaScript (rejected: stack)     |
| Tests         | Vitest + supertest + RTL     | course stack; in-memory DB, mocked `src/api`     | Jest (rejected: stack)           |

## Open Questions

_None pending — the three questions from the card were resolved in DEC-003 (see `reqs.md`)._

## Inform-tier Decisions

- The `items` example table/route from the starter was removed and replaced by `habits`/`checks`
  (the project card instructs replacing the example); no deployed data exists yet.
- The check-off endpoint returns the updated `Habit` (streak + `doneToday`) so the page can refresh one
  row without a full list reload.
- Server-local date uses `getFullYear`/`getMonth`/`getDate` (month is 0-based → `+1`).
