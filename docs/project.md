# Streak — a person building daily habits sees their streaks and a habit heatmap

Someone who is trying to build a few daily habits records each day's check-off and sees how
long their current streak is, plus a calendar heatmap of the recent past.

## User

One person building one to three daily habits (reading, exercise, no sugar), not a power user.

## Problem

She loses track of her habit chains: a missed day is forgotten, and there is no visible sense
of progress, so motivation fades.

## Requirements

2 to 4 requirements, each with one concrete example a test can check.

- **Add a habit** — name required (1–50 characters), daily cadence. Example: `"Read"` → accepted;
  `""` → refused.
- **Check off today** — marking a habit done records today's date for that habit; the same day
  cannot be counted twice. Example: not done today → done today; check again → still one check.
- **Current streak** — the number of consecutive done-days ending today. Example: done Mon and
  Tue (and today is Tue) → streak 2; a gap one day ago → streak 1.
- **Survives a reload** — habits and their checks persist. Example: add 2 habits and check one,
  reload → the same state is shown.

## Out of scope

Ideas not built now (they go to the backlog): accounts / multiple users, push or e-mail
reminders, weekly/monthly cadences, charts beyond the heatmap, social sharing, notes per check.

## Open questions

Questions to answer during the sprints:

- Is "today" the server's local date, or the browser's?
- Can a check-off be undone for today?
- Does a streak count all days, or only the habit's active days?

## Technology

The TypeScript course stack (Vite + React + Node/Express + SQLite, `node:sqlite`) — guide:
`~/ai4se/ai4se-kit/starters/webapp-ts/STACK.md`. Chosen for a rich UI (React + a CSS/SVG
heatmap).

## Demo

About 6 minutes: add two habits, check one today, show the streak and the heatmap filling,
reload to prove persistence, show one GSE-One Gate decision, and tell one lesson learned.

## Milestones

Card ready before the stack · on days 5 and 6, short sprints of about 3 complexity points, each
delivered and pushed · day review at the end of day 5 · last delivery at the closure of day 6.
