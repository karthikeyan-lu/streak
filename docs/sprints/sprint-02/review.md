---
gse:
  type: review
  sprint: 2
  branch: gse/sprint-02/feat/ui
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-003, TASK-004]
    implements: [REQ-001, REQ-002, REQ-003, REQ-006]
---

# Review — Streak UI (sprint 2)

## Method

Read-only review of `main..gse/sprint-02/feat/ui` (cards + heatmap + the additive `history`
API field) against STACK.md, the card, sprint-01 reqs, sprint-02 design/test-strategy.
Perspectives: ux/accessibility · code-reviewer · test-strategist · architect. Contrast ratios
computed from the actual CSS tokens. Findings continue from sprint 1 (RVW-001..010).

## Verdict

**Fix required.** 10 findings — 0 HIGH, 1 MEDIUM, 9 LOW. Production logic (history
bound/order/`checked`, streak, additive API, heatmap row math, no new deps, no N+1) verified
correct; findings concentrate on failure-state UX, accessibility contrast/readability, and
test coverage of the heatmap geometry.

### Verified correct (no finding)
- `history` = exactly 91 entries, oldest first, last === server today; `checked` correct.
- Heatmap row math (weekday rows via `grid-auto-flow: column`, 7 rows).
- Additive API; no regression; WCAG 2.5.3 label-in-name fixed from sprint 1; duplicate-submit
  guard present; loading + empty states exist.

### Findings

- **RVW-011 [MEDIUM]** (ux/state · src/App.tsx) — a failed initial `fetchHabits()` renders the
  **empty** state instead of an error, and the error text lands in the form's validation slot.
  **Status:** open.
- **RVW-012 [LOW]** (a11y · style.css) — heatmap empty cells 1.17:1, checked-vs-empty 2.80:1;
  state conveyed by colour alone. **Status:** open.
- **RVW-013 [LOW]** (a11y · style.css) — zero-streak badge 4.11:1 < AA 4.5:1. **Status:** open.
- **RVW-014 [LOW]** (a11y · style.css) — focus ring ≈1.97:1 < 3:1. **Status:** open.
- **RVW-015 [LOW]** (ux/a11y · src/App.tsx) — heatmap has no weekday/month labels or legend.
  **Status:** open.
- **RVW-016 [LOW]** (test-strategist · tests/App.test.tsx) — heatmap test asserts counts only,
  not cell→date order / weekday placement. **Status:** open.
- **RVW-017 [LOW]** (test-strategist · tests/App.test.tsx) — error branch untested. **Status:** open.
- **RVW-018 [LOW]** (code-reviewer · src/App.tsx) — add form interactive during the initial
  fetch; a race can drop the added habit from the UI. **Status:** open.
- **RVW-019 [LOW]** (ux · src/App.tsx) — `streakLabel(0)` = "Start today" (a CTA, misleading
  next to "Not yet today"). **Status:** open.
- **RVW-020 [LOW]** (ux · style.css) — grid min track 20rem overflows on ≤344px viewports.
  **Status:** open.
