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

  useEffect(() => {
    fetchHabits()
      .then(setHabits)
      .catch((e: Error) => setError(e.message));
  }, []);

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const habit = await createHabit(name);
      setHabits((list) => [...list, habit]);
      setName("");
    } catch (e) {
      setError((e as Error).message);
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
        <button type="submit">Add habit</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul className="habits">
        {habits.map((habit) => (
          <li key={habit.id}>
            <span>{habit.name}</span>
            <span aria-label={`${habit.name} streak`}>{streakLabel(habit.streak)}</span>
            <button
              type="button"
              onClick={() => onCheck(habit.id)}
              disabled={habit.doneToday}
              aria-label={`Check today for ${habit.name}`}
            >
              {habit.doneToday ? "Done today" : "Check today"}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
