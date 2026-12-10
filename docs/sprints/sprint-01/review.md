---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/feat/mvp
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-001, TASK-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-101]
---

# Review — Streak MVP (sprint 1)

## Method

Read-only review of `main..gse/sprint-01/feat/mvp` against STACK.md, the card, sprint-01
reqs/design/test-strategy and DEC-003. Perspectives: code-reviewer · test-strategist ·
architect · ux · security. Production code verified correct + secure; findings concentrate on
test honesty/robustness and a few LOW validation/a11y/UX details.

## Verdict

**Fix required.** 10 findings — 0 HIGH, 2 MEDIUM, 8 LOW.

### MEDIUM

- **RVW-001 [MEDIUM] [AI-INTEGRITY]** (test-strategist · tests/api.test.ts) — the perf
  assertion is a single un-warmed wall-clock sample that gates the Docker deploy; and TST-008's
  "cold cache" wording doesn't match what is measured (it seeds right before timing). **Status:** open.
- **RVW-002 [MEDIUM]** (test-strategist · tests/api.test.ts) — the REQ-004 test reuses the same
  in-memory DB and only rebuilds the app; it proves statelessness, not durable persistence.
  **Status:** open (temp-file DB: write, close, reopen, assert).

### LOW

- **RVW-003 [LOW]** — `/api/habits/:id` accepts `1.0`, `1e0`, `0x1`, `01` as id 1. **Status:** open.
- **RVW-004 [LOW]** — year-rollover streak untested. **Status:** open.
- **RVW-005 [LOW]** — `listHabits` N+1 queries (conforms to DES-004). **Status:** open (single fetch).
- **RVW-006 [LOW]** — `src/api.ts` `res.json()` on a non-JSON error masks the status. **Status:** open.
- **RVW-007 [LOW]** — streak value in `aria-label` on a role-less span. **Status:** open.
- **RVW-008 [LOW]** — check button aria-label vs visible label mismatch (WCAG 2.5.3). **Status:** open.
- **RVW-009 [LOW]** — duplicate submit possible while add is in flight. **Status:** open.
- **RVW-010 [LOW]** — the card's calendar heatmap is in neither the REQ set nor the backlog.
  **Status:** open (recorded as a pool backlog item for sprint 2).

## Clean areas (verified)

Streak algorithm (gap/month/year boundaries, "today absent → 0"), same-day idempotency
(composite PK + INSERT OR IGNORE), server-local date (DEC-003), input validation, 404 on
unknown/non-integer id, response shape, SQL injection (parameterised), and STACK.md/design
conformance (tables, routes, module split).
