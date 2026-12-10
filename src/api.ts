// The page talks to the server only through these functions (easy to replace in the tests).
export type Habit = { id: number; name: string; streak: number; doneToday: boolean };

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
  if (!res.ok) throw new Error((await res.json()).error ?? `POST /api/habits: ${res.status}`);
  return res.json();
}

export async function checkHabit(id: number): Promise<Habit> {
  const res = await fetch(`/api/habits/${id}/check`, { method: "POST" });
  if (!res.ok) throw new Error((await res.json()).error ?? `POST /api/habits/${id}/check: ${res.status}`);
  return res.json();
}
