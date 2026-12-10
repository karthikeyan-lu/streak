// The Streak page: a header, an add-habit form, and one card per habit with its streak badge,
// a GitHub-style contribution heatmap of the recent window, and a "Check today" control.
import { useEffect, useState, type FormEvent } from "react";
import {
  checkHabit,
  createHabit,
  fetchHabits,
  type Habit,
  type HabitHistory,
} from "./api";

// "3-day streak" once started, "Start today" at zero.
function streakLabel(streak: number): string {
  return streak === 0 ? "Start today" : `${streak}-day streak`;
}

// Local weekday of a "YYYY-MM-DD" day (0 = Sunday), used to align the heatmap rows.
function weekday(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

// A CSS-grid of day squares for the recent window: filled when checked, each with a date tooltip.
// The whole grid is exposed to assistive tech as one image with a summary label.
function Heatmap({ name, history }: { name: string; history: HabitHistory[] }) {
  const done = history.filter((d) => d.checked).length;
  const lead = history.length > 0 ? weekday(history[0].date) : 0;
  return (
    <div
      className="heatmap"
      role="img"
      aria-label={`${name}: ${done} of the last ${history.length} days checked`}
    >
      {Array.from({ length: lead }, (_, i) => (
        <span key={`lead-${i}`} className="day empty" aria-hidden="true" />
      ))}
      {history.map((entry) => (
        <span
          key={entry.date}
          className={entry.checked ? "day checked" : "day"}
          data-date={entry.date}
          data-checked={entry.checked ? "true" : "false"}
          title={`${entry.date} — ${entry.checked ? "done" : "not done"}`}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHabits()
      .then(setHabits)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    // Guard against a duplicate submit while the create is still in flight.
    if (adding) return;
    const trimmed = name.trim();
    // Inline validation — same rule as the server (1–50 characters after trimming).
    if (trimmed.length < 1) {
      setError("Enter a habit name.");
      return;
    }
    if (trimmed.length > 50) {
      setError("A habit name can be at most 50 characters.");
      return;
    }
    setError("");
    setAdding(true);
    try {
      const habit = await createHabit(trimmed);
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
    <main className="app">
      <header className="app-header">
        <h1>Streak</h1>
        <p className="tagline">Build your habits, one day at a time.</p>
      </header>

      <form className="add-form" onSubmit={onAdd} noValidate>
        <label htmlFor="name">Habit name</label>
        <div className="add-row">
          <input
            id="name"
            value={name}
            maxLength={50}
            placeholder="e.g. Read"
            autoComplete="off"
            aria-describedby={error ? "form-error" : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" disabled={adding || name.trim().length === 0}>
            {adding ? "Adding…" : "Add habit"}
          </button>
        </div>
        {error && (
          <p className="field-error" id="form-error" role="alert">
            {error}
          </p>
        )}
      </form>

      {loading ? (
        <p className="loading" role="status">
          Loading habits…
        </p>
      ) : habits.length === 0 ? (
        <p className="empty">No habits yet — add your first one</p>
      ) : (
        <ul className="habits">
          {habits.map((habit) => (
            <li key={habit.id}>
              <article className="habit-card">
                <div className="habit-head">
                  <h2>{habit.name}</h2>
                  <span className={`badge${habit.streak === 0 ? " badge-new" : ""}`}>
                    {streakLabel(habit.streak)}
                  </span>
                </div>
                <p className="habit-status">
                  {habit.doneToday ? "Checked today" : "Not yet today"}
                </p>
                <Heatmap name={habit.name} history={habit.history} />
                <button
                  type="button"
                  className="check-btn"
                  onClick={() => onCheck(habit.id)}
                  disabled={habit.doneToday}
                  aria-label={
                    habit.doneToday
                      ? `Done today for ${habit.name}`
                      : `Check today for ${habit.name}`
                  }
                >
                  {habit.doneToday ? (
                    <>
                      Done today <span aria-hidden="true">✓</span>
                    </>
                  ) : (
                    "Check today"
                  )}
                </button>
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
