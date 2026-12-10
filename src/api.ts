// The page talks to the server only through these functions (easy to replace in the tests).
// One day of the bounded recent window returned with each habit (for the heatmap).
export type HabitHistory = { date: string; checked: boolean };
export type Habit = {
  id: number;
  name: string;
  streak: number;
  doneToday: boolean;
  history: HabitHistory[];
};

// Turn a non-ok response into an Error message: prefer the JSON `{ error }` when the body is
// JSON, otherwise fall back to the HTTP status so a non-JSON error is never swallowed.
async function errorFrom(res: Response, fallback: string): Promise<Error> {
  const text = await res.text();
  if (text) {
    try {
      const body = JSON.parse(text) as { error?: unknown };
      if (typeof body?.error === "string") return new Error(body.error);
    } catch {
      // Not JSON — fall through to the status-based message.
    }
  }
  return new Error(`${fallback}: ${res.status}`);
}

export async function fetchHabits(): Promise<Habit[]> {
  const res = await fetch("/api/habits");
  if (!res.ok) throw new Error(`GET /api/habits: ${res.status}`);
  return res.json();
}

export async function createHabit(name: string): Promise<Habit> {
  const res = await fetch("/api/habits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw await errorFrom(res, "POST /api/habits");
  return res.json();
}

export async function checkHabit(id: number): Promise<Habit> {
  const res = await fetch(`/api/habits/${id}/check`, { method: "POST" });
  if (!res.ok) throw await errorFrom(res, `POST /api/habits/${id}/check`);
  return res.json();
}
