---
gse:
  type: test
  sprint: 1
  branch: gse/sprint-01/feat/mvp
  traces:
    derives_from: [TASK-001, TASK-002, DES-004]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-101]
    decided_by: [DEC-003]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 1

> Test IDs are project-unique and never reused. Each TST names the REQs it checks in `**Validates:**`.

## Test Strategy

- **Domain:** web (React client + JSON API + SQLite)
- **Pyramid target:** Unit 50% / Integration 37% / E2E 13% / Policy 0%
- **Coverage target:** 60% of new code (Vitest; not gated during the build)
- **Framework:** Vitest (unit + integration + perf), supertest (API, in-memory DB), React Testing Library + jsdom (pages, `src/api` mocked)
- **Rationale:** (1) the streak is the risky logic — its boundaries (empty / 1 / 2 / gap) are cheaply and precisely unit tested on the pure module; (2) the API is thin but carries the validation and idempotency rules, best proven end-to-end with supertest on an in-memory database; (3) the page is a small surface — one component test proves list/add/check wiring without a browser; the performance NFR is timed on the streak computation itself.
- **Alternative considered:** skip unit tests and rely on Playwright E2E over a real server (Now: slower feedback, flaky; 3 months: brittle suite as the UI grows; 1 year: high maintenance cost, little granular debugging — rejected in favour of the fast Vitest pyramid).
- **Revisit when:** the heatmap / interactive UI arrives (add visual or E2E tests), a security-sensitive feature lands (auth), or REQ-101 is stressed with larger data.
- **CI:** all levels run in the Docker build (`npm run test:run`) — a failing test stops the deployment.

## Unit Tests

### TST-001 — streak: no checks → 0

- **Validates:** REQ-003
- **Component:** `server/streak.ts` — `streak()`
- **Scenario:** a habit that was never checked off
- **Given:** `checkedDates = []`, `today = "2026-12-10"`
- **When:** `streak([], today)` is called
- **Then:** it returns `0`
- **Edge cases:** empty list; today's date absent from a non-empty list
- **Level:** unit

### TST-002 — streak: a single done-day ending today → 1

- **Validates:** REQ-003
- **Component:** `server/streak.ts` — `streak()`
- **Scenario:** done today only
- **Given:** `checkedDates = ["2026-12-10"]`, `today = "2026-12-10"`
- **When:** `streak(...)` is called
- **Then:** it returns `1`
- **Edge cases:** today counted exactly once even when duplicated in the list
- **Level:** unit

### TST-003 — streak: two consecutive done-days ending today → 2

- **Validates:** REQ-003
- **Component:** `server/streak.ts` — `streak()`
- **Scenario:** done Mon and Tue, today is Tue
- **Given:** `checkedDates = ["2026-12-09", "2026-12-10"]`, `today = "2026-12-10"`
- **When:** `streak(...)` is called
- **Then:** it returns `2`
- **Edge cases:** consecutive run longer than 2; a month boundary in the run
- **Level:** unit

### TST-004 — streak: a gap breaks the run

- **Validates:** REQ-003
- **Component:** `server/streak.ts` — `streak()`
- **Scenario:** a missing calendar day (yesterday not done)
- **Given:** done `2026-12-08` and `2026-12-10` (gap on `2026-12-09`), `today = "2026-12-10"`
- **When:** `streak(...)` is called
- **Then:** it returns `1`
- **Edge cases:** done yesterday but not today → `0`; a completed run before the gap is not counted
- **Level:** unit

## Integration Tests

### TST-005 — add a habit: valid accepted, invalid refused

- **Validates:** REQ-001, REQ-004
- **Components:** HTTP client → `server/app.ts` → `server/db.ts` → SQLite (in-memory)
- **Scenario:** POST a valid name and an invalid name
- **Setup:** fresh in-memory DB per test; injected fixed `today`
- **Steps:**
  1. `POST /api/habits { name: "Read" }` → expect `201` and body `{ name: "Read", streak: 0, doneToday: false }`.
  2. `POST /api/habits { name: "   " }` → expect `400` `{ error }`, habit count unchanged.
  3. `POST /api/habits { name: "x".repeat(51) }` → expect `400` `{ error }`.
- **Expected:** valid habit persisted and listed; invalid inputs refused without side effects.
- **Teardown:** the in-memory database is discarded with the test.
- **Level:** integration

### TST-006 — check idempotent; list returns streak + doneToday; unknown → 404

- **Validates:** REQ-002, REQ-003, REQ-004
- **Components:** HTTP client → `server/app.ts` → `server/db.ts` → SQLite (in-memory)
- **Scenario:** check a habit twice on the same day, seed a two-day streak, then check an unknown id
- **Setup:** add a habit, then `POST /api/habits/:id/check` twice with the same injected `today`
- **Steps:**
  1. First check → `200`, `doneToday: true`, `streak: 1`.
  2. Second check (same day) → `200`, still `streak: 1`; rows in `checks` for the habit → exactly `1`.
  3. Check the habit on the previous day (`2026-12-09`), then today → `GET /api/habits` shows `streak: 2`.
  4. `POST /api/habits/999/check` → expect `404` `{ error }`.
- **Expected:** "one check per habit per day" holds; the list shape is `{ id, name, streak, doneToday }`.
- **Teardown:** the in-memory database is discarded with the test.
- **Level:** integration

## E2E Tests

### TST-007 — the page lists habits, adds one and checks one off

- **Validates:** REQ-001, REQ-002, REQ-003
- **User flow:** add a habit, see it listed with its streak, check it off today, see it become done
- **Preconditions:** `src/api` replaced by `vi.mock` (no server); jsdom environment
- **Steps:**
  1. Render the page → the mocked habits (with streak) are listed.
  2. Type a name in the "Habit name" field and add → the new habit appears.
  3. Click the habit's "Check today" control → the control becomes disabled ("Done today") and the streak updates.
- **Success criteria:** all three interactions reflect the mocked API results; no real network call.
- **Level:** e2e (component)

## Performance Test

### TST-008 — streak list stays under 200 ms for 50 habits × 365 days

- **Validates:** REQ-101
- **Component:** `server/db.ts` — `listHabits()` over SQLite (in-memory) + `server/streak.ts`
- **Scenario:** 50 habits, each with 365 consecutive checks ending today
- **Given:** a seeded in-memory database (50 × 365 rows)
- **When:** `listHabits(db, today)` is run once to warm the cache, then timed over 3 runs (the median is asserted)
- **Then:** the median elapsed time `< 200 ms` and every habit reports `streak: 365`
- **Edge cases:** the first run is a warm-up and is not asserted (it measures cache/statement setup, not the computation); the median of 3 dampens a single noisy sample
- **Level:** integration (performance)

## Test Data

| Dataset              | Purpose                              | Location                        |
|----------------------|--------------------------------------|---------------------------------|
| Fixed dates (Dec 2026) | deterministic streak boundaries    | inline fixtures in tests        |
| In-memory SQLite     | fresh DB per API/perf test          | `openDb(":memory:")`            |
| Mocked `src/api`     | page test without a server          | `vi.mock("../src/api")`         |

## Coverage Map

| Requirement | Unit Tests                   | Integration      | E2E      | Risk Level |
|-------------|------------------------------|------------------|----------|------------|
| REQ-001     |                              | TST-005          | TST-007  | medium     |
| REQ-002     |                              | TST-006          | TST-007  | high       |
| REQ-003     | TST-001, TST-002, TST-003, TST-004 | TST-006   | TST-007  | high       |
| REQ-004     |                              | TST-005, TST-006 |          | medium     |
| REQ-101     |                              | TST-008          |          | low        |

## Notes

- The API tests inject a fixed `today` (`createApp(db, { today: () => "2026-12-10" })`) so streak/idempotency
  assertions are deterministic and independent of the wall clock.
- The page test replaces `src/api` (`vi.mock`) — it never hits the network.
- REQ-101 is measured on `listHabits` (the streak computation) rather than the full HTTP round-trip, to
  isolate the metric from transport/serialisation overhead.
- REQ-004 durable persistence is proven in `tests/api.test.ts` by a temp-file database round-trip:
  write a habit + check, close the database file, reopen it, and assert the habit, check and streak
  survive (not by reusing the same in-memory database).
