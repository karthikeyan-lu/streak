---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/feat/ui
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-003, TASK-004, DES-005]
    implements: [REQ-003]
    decided_by: []
---

# Test Definitions — Sprint 2 (UI: heatmap + cards)

_Lightweight extension of the sprint-1 test strategy (`docs/sprints/sprint-01/test-strategy.md`).
The pyramid, framework and CI are unchanged: Vitest (unit + integration), supertest (API,
in-memory DB), React Testing Library + jsdom (pages, `src/api` mocked), run in the Docker build._

## Strategy note

This sprint changes a UI and adds one additive API field, so the strategy is adapted, not replaced:

- **Unit** — a new boundary test for the pure `recentDays(today, days)` helper (`tests/streak.test.ts`).
- **Integration** — one new API test, **TST-009**, proving the bounded, correctly-dated `history`.
- **E2E (component)** — **TST-007** is **expanded** (same id, sprint-1 test kept and grown): the page
  test now also asserts the loading state, the empty state, the rendered cards, the heatmap cell
  count and the "Done today ✓" disabled control.
- **Visual/E2E (browser)** — not added this sprint: the heatmap is asserted structurally (cell count
  + checked flags + per-cell tooltip) rather than by pixel screenshot; revisit if the UI grows.

## Integration Tests

### TST-009 — habits carry a bounded, correct recent history (heatmap data)

- **Validates:** REQ-003 (streak history made visible), DES-005
- **Components:** HTTP client → `server/app.ts` → `server/db.ts` → SQLite (in-memory) → `server/streak.ts`
- **Scenario:** list habits with and without checks; seed two days; read the history back
- **Setup:** fresh in-memory DB per test; injected fixed `today = "2026-12-10"`
- **Steps:**
  1. `POST /api/habits { name: "Read" }` → `history` has **91** entries, all `checked: false`.
  2. Check the habit on `2026-12-09`, then on `2026-12-10`.
  3. `GET /api/habits` → `history[0].date === "2026-09-11"` (today − 90), last entry `"2026-12-10"`.
  4. The checked entries are exactly `["2026-12-09", "2026-12-10"]`, oldest first.
- **Expected:** history is present, bounded to 91 days, oldest first ending at the server's today,
  with `checked` true iff the day is recorded; no duplicate day.
- **Edge cases:** the window size is constant (91) regardless of check count; a habit with no checks
  still carries a full, all-unchecked window.
- **Level:** integration

## Test Data

| Dataset                | Purpose                              | Location                          |
|------------------------|--------------------------------------|-----------------------------------|
| Fixed dates (Dec 2026) | deterministic window + streak bounds | inline fixtures in tests          |
| In-memory SQLite       | fresh DB per API test                | `openDb(":memory:")`              |
| 91-day window fixture  | page test without a server           | built in the `vi.mock` factory    |

## Coverage Map (sprint 2 additions)

| Requirement | Unit                         | Integration | E2E            | Risk Level |
|-------------|------------------------------|-------------|----------------|------------|
| REQ-003     | `recentDays` boundary (new)  | TST-009     | TST-007 (grown) | high       |
