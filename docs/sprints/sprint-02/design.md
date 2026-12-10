---
gse:
  type: design
  sprint: 2
  branch: gse/sprint-02/feat/ui
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-003, TASK-004, REQ-003]
    implements: [REQ-003]
    tested_by: [TST-009]
---

# Design — Sprint 2 (UI: heatmap + cards)

_Lightweight design for a UI-polish sprint. The system architecture is unchanged; the only
structural change is one additive field on the habits API._

## System Overview

_Carried over from sprint 1 (`docs/sprints/sprint-01/design.md`)._

Streak is a single TypeScript app on the course stack (`STACK.md`):

- **Client** — a React single-page app built by Vite (`src/`), talking to the server only through
  `src/api.ts`. The page is now a header, an add-habit form, and one **card per habit** with a
  streak badge, a heatmap and a "Check today" control.
- **Server** — one Node/Express process (`server/`) serving the JSON API under `/api/` and, in
  production, the built client from `dist/client`.
- **Storage** — one SQLite file (`node:sqlite`) under `DATA_DIR`. No second service.

Per-habit streak logic stays in the pure module `server/streak.ts`; the heatmap window is produced
by a second pure helper there, `recentDays(today, days)`.

## Design Decisions

### DES-005 — Bounded recent history on `GET /api/habits`

- **Context:** the sprint-2 heatmap needs, per habit, which recent days were checked — but the
  client has no way to know the server's "today" (DEC-003: today is the server-local date), so it
  cannot build the window itself.
- **Options Considered:**
  1. `history: { date: string; checked: boolean }[]` — the whole bounded window (91 days, inclusive
     of today), each day labelled checked/unchecked.
  2. `history: string[]` — only the checked ISO dates inside the window; the client infers the
     grid, but without "today" it cannot place empty days or align weekdays.
- **Decision:** Option 1 — a 91-entry window, oldest first, ending at the server's today.
- **Rationale:** the server owns "today" and the window boundary, so it should hand the client a
  ready-to-render, bounded structure. The payload is capped (91 × small object) and the client does
  no date arithmetic. 91 days ≈ 13 weekly columns for a GitHub-style heatmap.
- **Trade-offs:** a slightly larger list response (bounded, constant per habit); accepted — the
  history is additive and the existing `{ id, name, streak, doneToday }` fields are unchanged.
- **Implements:** REQ-003 (streak history made visible)
- **Status:** accepted

## Interface Contracts — change

_Carried over from sprint 1, with one additive field._

### Interface: Habits JSON API — `Habit` shape

- **Provider:** `server/app.ts` (+ `server/db.ts`)
- **Consumer:** `src/api.ts`
- **Contract:** `Habit = { id: number; name: string; streak: number; doneToday: boolean;
  history: { date: string; checked: boolean }[] }`.
  - `history` is bounded to `HISTORY_DAYS = 91` entries, **oldest first**, the last entry equal to
    the server's `today`; `checked` is true iff that day is recorded for the habit.
  - `GET /api/habits`, `POST /api/habits` and `POST /api/habits/:id/check` all return this shape.
  - The existing fields, status codes and error contract (`400`/`404` `{ error }`) are unchanged.
- **Helper:** `server/streak.ts` — `recentDays(today: string, days: number): string[]` returns the
  `days` local calendar days ending at `today` (inclusive), oldest first (pure, no I/O).

## Data Model — unchanged

_Carried over from sprint 1: `habits(id, name)` + `checks(habit_id, date)` with the composite
primary key. The history is derived from `checks` at read time; no schema change, no migration._

## Open Questions

_None — the sprint is UI-only and REQ-001..004/101 carry over from sprint 1._
