---
gse:
  type: release
  sprint: 2
  version: v0.2.0
  tag: v0.2.0
  commit: 3726dcd
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    implements: [TASK-003, TASK-004]
---

# Release v0.2.0 — Streak UI (habit cards + heatmap)

## Overview

Sprint 2 makes Streak look like a real product: each habit is a **card** with a streak badge,
a **GitHub-style heatmap** of the last 12 weeks, and a state-aware **Check today** button;
plus a tidy add form, loading/empty/error states, and an accessible, responsive light theme.
One additive API field (`history`), no new dependencies.

## What's New

- **Habit cards** — name, streak badge ("N-day streak" / "No streak yet"), relative status
  ("Checked today" / "Not yet today"), and a **heatmap** (weekday rows, less/more legend,
  per-day tooltips). (TASK-004)
- **Heatmap data** — `GET/POST /api/habits` now return a bounded `history` (91 days, oldest
  first, last = server today). (TASK-003)
- **Robust states** — loading, empty ("No habits yet"), and a dedicated **load-error + Retry**
  block (a failed load is no longer shown as "empty").

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **32 / 32 passing** |
| Build | green (`vite build` + `tsc`) |
| Review findings | 10 raised (1 MEDIUM, 9 LOW) · **10 fixed** |
| New dependencies | none |

## Notes

- Accessibility hardening this sprint: heatmap empty-cell contrast + legend, AA badge/focus
  contrast, weekday labels, WCAG 2.5.3 label-in-name.
- The heatmap (RVW-010, deferred from sprint 1) is now delivered as **REQ-006**.

## Sprint History

- **Goal:** the real-app UI. **Delivered:** TASK-003 (2) + TASK-004 (3) = 5 pts.
- **Commits:** `feat/ui` (5 commits) merged `--no-ff` into `main` (`3726dcd`); tagged **v0.2.0**.
