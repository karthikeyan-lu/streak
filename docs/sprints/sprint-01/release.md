---
gse:
  type: release
  sprint: 1
  version: v0.1.0
  tag: v0.1.0
  commit: 10e17bb
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    implements: [TASK-001, TASK-002]
---

# Release v0.1.0 — Streak MVP

## Overview

Streak lets you add daily habits, check one off today, and see the current streak — a
working, tested MVP on the course TypeScript stack (React + Express + `node:sqlite`), one
container, no new dependencies. The bright "real-app" UI (heatmap, cards) is sprint 2.

## What's New

- **Habits API** — `GET /api/habits` (each habit with `streak` + `doneToday`),
  `POST /api/habits` (validated), `POST /api/habits/:id/check` (idempotent). (TASK-001)
- **Streak page** — list habits with their streak and a "Check today" button; an add form. (TASK-002)
- **Streak logic** — a pure `streak(checkedDates, today)` on the server's **local** date (DEC-003).

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **22 / 22 passing** (streak · api · App) |
| Build (`vite build` + `tsc`) | green |
| Review findings | 10 raised (2 MEDIUM, 8 LOW) · **10 fixed** |
| New dependencies | none |

## Known Issues

- The calendar **heatmap** (the card's headline visual) is deferred to sprint 2 (recorded as a
  pool backlog item — RVW-010).

## Sprint History

- **Goal:** the Streak MVP. **Delivered:** TASK-001 (3) + TASK-002 (2) = 5 pts.
- **Commits:** `feat/mvp` (4 commits) merged `--no-ff` into `main` (`10e17bb`); tagged **v0.1.0**.
