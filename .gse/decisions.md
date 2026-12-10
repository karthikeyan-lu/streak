# Decision Journal

<!-- Append DEC-NNN entries below. Gate/Inform: full format. Auto-tier: logged in decisions-auto.log. -->
<!-- Target: .gse/decisions.md -->
<!-- This is the AUTHORITATIVE format — spec §11 and activities reference this template. -->

## Format

Each DEC-NNN entry follows this canonical structure — the single DEC format; activities and spec §11.2 — Format follow it. The `sprint:` field is REQUIRED — it lets `/gse:compound` Axe 2 filter entries by sprint.

### DEC-NNN — <Short title>

- **Sprint:** {NN}                           <!-- integer sprint number; `null` for pre-sprint-1 decisions (e.g., Intent Capture, Adopt Mode choices) -->
- **Type:** scope-shaping | architectural | methodology-deviation | behavioral | cosmetic
- **Tier:** Gate | Inform | Auto             <!-- per spec §P7 — Risk-Based Decision Classification -->
- **Date:** YYYY-MM-DD
- **Activity:** /gse:<activity>                <!-- the activity that raised the decision -->
- **Branch:** <branch name>                  <!-- optional -->
- **Decision:** <what was decided, one sentence>
- **Context:** <why this decision was needed — the situation that prompted it>
- **Options considered:** <if Tier=Gate: list the options presented to the user; otherwise: "not applicable (Inform/Auto tier)">
- **Chosen:** <the selected option>          <!-- Tier=Gate only -->
- **Excluded alternative:** <choice-Gates with P8 consequence analysis only: the credible option deliberately NOT offered + exclusion reason (spec §P8 — anti-framing rule); omit this line otherwise>
- **Rationale:** <why this option was chosen — link to requirements, constraints, or trade-offs>
- **Consequence horizon:**                   <!-- choice-Gates with P8 analysis: the CHOSEN option's horizons only; omit otherwise -->
  - **Now:** <immediate effect>
  - **3 months:** <medium-term effect>
  - **1 year:** <long-term effect>
- **Reversibility:** High cost | Medium cost | Low cost   <!-- Tier=Gate; omit otherwise -->
- **Review trigger:** <when to revisit this decision>     <!-- optional -->
- **Traces:**                                <!-- optional, lists of related artefact IDs -->
  - derives_from: [OQ-NNN | REQ-NNN | DES-NNN | ...]
  - impacts: [DES-NNN | TASK-NNN | ...]
  - supersedes: [DEC-NNN]
- **Status:** draft | accepted | superseded
- **Decided by:** user | agent

<!-- Begin DEC entries below this line. Entries are appended chronologically. -->

### DEC-001 — Adopt annotation: new artefacts only

- **Sprint:** null
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:go (adopt)
- **Decision:** Annotate only GSE-One-created artefacts; leave the course starter files untouched.
- **Rationale:** same choice as PlantWater/CalcApp; the starter stays pristine.
- **Decided by:** user (carried choice)

### DEC-002 — Mode = Full

- **Sprint:** null
- **Type:** methodological
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:go (mode selection)
- **Decision:** Run Streak in **Full** mode.
- **Context:** persistence (node:sqlite) + CI (Dockerfile) + tests -> Full.
- **Decided by:** user (carried choice)

### DEC-003 — Local calendar-day semantics for today, checks and streaks

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:reqs
- **Branch:** gse/sprint-01/feat/mvp
- **Decision:** "today" is the **server's local calendar date**; a check-off **cannot be undone** this sprint; a streak counts **all calendar days**.
- **Context:** the three open questions of the card (`docs/project.md`): server vs browser date, undo, active-days vs all-days. They shape REQ-002 and REQ-003 acceptance criteria and the data model.
- **Options considered:**
  1. Server-local date · all calendar days · no undo.
  2. Browser-local date · habit's active days · undo supported.
- **Chosen:** option 1.
- **Excluded alternative:** storing the browser's timezone on the request (a `X-Local-Date` header) — excluded because it complicates the API for a single-user app and makes "today" ambiguous across tabs; consequence: a user travelling across timezones sees the server's day boundary.
- **Rationale:** one authoritative definition of "today" keeps the API, the database and the tests consistent (the same date is used to write a check and to compute the streak). Undo and per-habit cadences are out of scope of the MVP (backlog).
- **Consequence horizon:**
  - **Now:** checks and streaks are deterministic; tests inject a fixed `today`.
  - **3 months:** if reminders or multi-timezone users arrive, revisit the date source.
  - **1 year:** undo / per-habit schedules become backlog items; the schema (composite PK per day) already accommodates undo by deleting the row.
- **Reversibility:** Low cost — the date source and undo policy are isolated behind the `today()` helper and the `checks` table.
- **Review trigger:** the first reminder feature, or a user request for undo.
- **Traces:**
  - derives_from: [REQ-002, REQ-003]
  - impacts: [DES-001, DES-003, DES-004]
- **Status:** accepted
- **Decided by:** user (carried choice)
