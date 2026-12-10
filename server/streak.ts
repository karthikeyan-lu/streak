// Pure streak logic — no I/O, no dependencies. Dates are local calendar days "YYYY-MM-DD".
// "Today" is the server's local date (see DEC-003); a streak counts all calendar days.

// Build a local calendar day string from a Date (uses the local components, not UTC).
export function localDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// The server's local calendar date, the single definition of "today" (DEC-003).
export function todayLocal(): string {
  return localDay(new Date());
}

// Number of consecutive done-days ending at `today`. Walks back one local day at a time
// while the day is present in `checkedDates`; returns 0 when `today` itself is absent.
export function streak(checkedDates: string[], today: string): number {
  const done = new Set(checkedDates);
  const [year, month, day] = today.split("-").map(Number);
  const cursor = new Date(year, month - 1, day); // local midnight
  let count = 0;
  while (done.has(localDay(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

// The `days` local calendar days ending at `today` (inclusive), oldest first. Bounds the recent
// window shipped to the client for the heatmap (e.g. 91 days ≈ 13 weeks). Pure, no I/O.
export function recentDays(today: string, days: number): string[] {
  const [year, month, day] = today.split("-").map(Number);
  const cursor = new Date(year, month - 1, day); // local midnight
  const result: string[] = [];
  for (let i = 0; i < days; i += 1) {
    result.push(localDay(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  return result.reverse(); // oldest first, ending at `today`
}
