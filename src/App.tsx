// The Streak page: the habits with their current streak and a daily check-off, plus a form to add one.
import { useEffect, useState, type FormEvent } from "react";
import { checkHabit, createHabit, fetchHabits, type Habit } from "./api";

function streakLabel(streak: number): string {
  return `${streak} day${streak === 1 ? "" : "s"}`;
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchHabits()
      .then(setHabits)
      .catch((e: Error) => setError(e.message));
  }, []);

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    // Guard against a duplicate submit while the create is still in flight.
    if (adding) return;
    setError("");
    setAdding(true);
    try {
      const habit = await createHabit(name);
      setHabits((list) => [...list, habit]);
      setName("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function onCheck(id: number) {
    setError("");
    try {
      const habit = await checkHabit(id);
      setHabits((list) => list.map((h) => (h.id === id ? habit : h)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main>
      <h1>Streak</h1>
      <form onSubmit={onAdd}>
        <label htmlFor="name">Habit name</label>
        <input
          id="name"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" disabled={adding}>
          {adding ? "Adding…" : "Add habit"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul className="habits">
        {habits.map((habit) => (
          <li key={habit.id}>
            <span>{habit.name}</span>
            <span className="streak">
              <span className="visually-hidden">{`${habit.name} streak: `}</span>
              <span className="streak-value">{streakLabel(habit.streak)}</span>
            </span>
            <button
              type="button"
              onClick={() => onCheck(habit.id)}
              disabled={habit.doneToday}
              aria-label={`${habit.doneToday ? "Done today" : "Check today"} for ${habit.name}`}
            >
              {habit.doneToday ? "Done today" : "Check today"}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
