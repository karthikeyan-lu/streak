---
gse:
  type: requirement
  sprint: 1
  branch: gse/sprint-01/feat/mvp
  elicitation_summary: "User (card docs/project.md): one person building 1–3 daily habits records each day's check-off and sees the current streak. Needs: add a habit (name 1–50), check off today (no double count), see the current consecutive-day streak, and keep habits + checks across a reload. Quality: the streak computation must stay fast with many habits × days. Open questions resolved in DEC-003: today = server local date; no undo this sprint; streak counts all calendar days."
  traces:
    derives_from: [PLN-001, TASK-001, TASK-002]
    decided_by: [DEC-002, DEC-003]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 1

> ID convention: REQ-001..REQ-099 for functional requirements, REQ-101..REQ-199
> for non-functional requirements. IDs are project-unique and never reused.

## Functional Requirements

### REQ-001 — Add a habit

- **Feature:** habits
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** habit tracker (the single user)
- **Capability:** add a new daily habit with a name
- **Rationale:** start tracking a habit I want to build
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the name `"Read"` (1–50 characters), when I add the habit, then it is stored and listed as a habit.
  2. Given an empty name `""` (or whitespace only), when I add the habit, then it is refused with an error and no habit is created.
  3. Given a name longer than 50 characters, when I add the habit, then it is refused with an error and no habit is created.
  4. Given a name with surrounding whitespace (`"  Read  "`), when I add the habit, then the stored name is trimmed (`"Read"`).
- **Traces:** derives_from (TASK-001, TASK-002) | tested_by (TST-005, TST-007) | supersedes (—) | superseded_by (—)

### REQ-002 — Check off today

- **Feature:** habits
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** habit tracker (the single user)
- **Capability:** mark a habit done for today
- **Rationale:** record the day's check-off and see it reflected immediately
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a habit not yet checked today, when I check it off, then today's date is recorded for that habit and it is shown as done today.
  2. Given a habit already checked today, when I check it off again, then no second check is recorded — still exactly one check for today (idempotent).
  3. Given a habit id that does not exist, when I check it off, then the request is refused (404) and no check is recorded.
- **Traces:** derives_from (TASK-001, TASK-002) | tested_by (TST-006, TST-007) | supersedes (—) | superseded_by (—)

### REQ-003 — Current streak

- **Feature:** streak
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** habit tracker (the single user)
- **Capability:** see the number of consecutive done-days ending today
- **Rationale:** a visible chain of done-days keeps motivation alive (a missed day must show)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given no done-days, when the streak is computed, then it is 0.
  2. Given a habit done today only, when the streak is computed, then it is 1.
  3. Given done-days for Mon and Tue and today is Tue, when the streak is computed, then it is 2.
  4. Given done today but not yesterday (a one-day gap), when the streak is computed, then it is 1.
  5. Given not done today, when the streak is computed, then it is 0 — even if yesterday (and before) were done.
- **Traces:** derives_from (TASK-001, TASK-002) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-006, TST-007) | supersedes (—) | superseded_by (—)

### REQ-004 — Survives a reload

- **Feature:** persistence
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** habit tracker (the single user)
- **Capability:** keep habits and their checks across a page reload / server restart
- **Rationale:** the streak must survive a browser reload or a server restart, not live in browser memory
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given I added two habits and checked one, when the state is read again (reload / new request), then the same habits, checks and streaks are returned.
  2. Habits and checks are stored in SQLite on the server; nothing needed to restore state is kept only in browser memory.
- **Traces:** derives_from (TASK-001) | tested_by (TST-005, TST-006) | supersedes (—) | superseded_by (—)

## Non-Functional Requirements

### REQ-101 — Streak computation stays fast

- **Feature:** streak
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** non-functional
- **Category:** performance
- **Metric:** time to compute the streaks for the whole habit list
- **Target:** < 200 ms for 50 habits × 365 done-days
- **Measurement:** automated timing test (TST-008) that seeds 50 habits with 365 consecutive checks each and asserts the list-with-streak computation completes in under 200 ms
- **Priority:** Must
- **Traces:** derives_from (TASK-001) | tested_by (TST-008) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None yet._

## Traceability Matrix

| Req ID  | Feature     | Since    | Design              | Tests                     | Status   | Superseded by |
|---------|-------------|----------|---------------------|---------------------------|----------|---------------|
| REQ-001 | habits      | sprint 1 | DES-001, DES-002    | TST-005, TST-007          | approved | —             |
| REQ-002 | habits      | sprint 1 | DES-001, DES-003    | TST-006, TST-007          | approved | —             |
| REQ-003 | streak      | sprint 1 | DES-003, DES-004    | TST-001..TST-004, TST-006, TST-007 | approved | —             |
| REQ-004 | persistence | sprint 1 | DES-001, DES-003    | TST-005, TST-006          | approved | —             |
| REQ-101 | streak      | sprint 1 | DES-004             | TST-008                   | approved | —             |

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Yes      | REQ-101      | —               |
| Security          | Partial  | —            | Single-user, no accounts/auth this sprint (out of scope per card); name input validated server-side |
| Reliability       | Yes      | REQ-002, REQ-004 | Composite PK makes check-off idempotent; SQLite persists across restart |
| Usability         | Yes      | REQ-001, REQ-002 | Server validates name and returns an actionable `{ error }` on 400 |
| Maintainability   | Yes      | REQ-003      | Streak isolated in a pure module (`server/streak.ts`); tested at boundaries |
| Accessibility     | Partial  | REQ-001, REQ-002 | Form labels + aria on controls; full WCAG audit deferred to the UI-polish sprint |
| Compatibility     | Yes      | REQ-004      | Target: the course stack (modern browsers, Node ≥ 22.13, ARM64) |

## Open Questions

_Resolved at REQS via DEC-003. All three questions from `docs/project.md` are answered._

- **OQ-001** — Is "today" the server's local date, or the browser's?
  - resolves_in: REQS
  - impact: scope-shaping
  - status: resolved
  - raised_at: docs/project.md
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "The server's local calendar date (getFullYear/getMonth/getDate), computed once per request via a `today()` helper."
  - answered_by: user
  - confidence: High
  - traces: [DEC-003]
- **OQ-002** — Can a check-off be undone for today?
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - raised_at: docs/project.md
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "No — undo is out of scope for this sprint (backlog). Check-off is idempotent but not reversible."
  - answered_by: user
  - confidence: High
  - traces: [DEC-003]
- **OQ-003** — Does a streak count all days, or only the habit's active days?
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - raised_at: docs/project.md
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "All calendar days — every habit has a daily cadence, so a missed calendar day breaks the streak."
  - answered_by: user
  - confidence: High
  - traces: [DEC-003]
