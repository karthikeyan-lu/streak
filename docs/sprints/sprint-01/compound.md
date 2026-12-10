---
gse:
  type: capitalize
  sprint: 1
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Capitalization — Sprint 1 (Streak MVP)

## Axe 1: Project Capitalization

### What went well
- Condensing requirements + design + production into one sprint reached a tested MVP fast.
- A pure `streak()` module made the tricky logic (gap/month/year boundaries) cheap to unit-test.

### What could be improved
- The card's headline visual (the heatmap) was not in any REQ/backlog item at review time
  (RVW-010). Lesson: a card feature not in sprint 1 must be recorded as a backlog item when the
  sprint is scoped, not left implicit.

### Lessons learned
- The perf assertion (RVW-001) gated the Docker build with a single un-warmed sample; warm +
  median, and the test wording must match what is measured (AI-integrity).
- REQ-004 "survives a restart" needs a real close/reopen of a file DB, not an in-memory reuse
  (RVW-002).

### Patterns / best practices
- Pure derivation module + injectable clock (`createApp(db, today)`) → deterministic, fast tests.

### Technical debt
- Deferred: the heatmap → pool TASK-003 (RVW-010).

## Axe 2: Methodology Capitalization

- Observations → theme "test evidence honesty" (perf sample, persistence proxy). Route: local export.

## Axe 3: Competency Capitalization

- Practised: condensed sprint (reqs+produce together), streak/date arithmetic, and the
  review→fix loop with an adversarial perf/edge review.
