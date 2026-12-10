// The database: one SQLite file, $DATA_DIR/$DB_FILE (default app.db; /data on the server, ./data on your laptop).
// node:sqlite is built into Node 22: no native module to compile, it runs on ARM64 as is.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { recentDays, streak } from "./streak.js";

// One day in the recent window shipped for the heatmap: the local date and whether it was checked.
export type HabitHistory = { date: string; checked: boolean };
export type Habit = {
  id: number;
  name: string;
  streak: number;
  doneToday: boolean;
  history: HabitHistory[];
};
type HabitRow = { id: number; name: string };

// Size of the bounded recent window (inclusive of today): 91 days ≈ 13 weeks for the heatmap.
export const HISTORY_DAYS = 91;

// Pass ":memory:" in the tests: a fresh, empty database each time.
export function openDb(dataDir: string, dbFile = "app.db"): DatabaseSync {
  let file = ":memory:";
  if (dataDir !== ":memory:") {
    mkdirSync(dataDir, { recursive: true });
    file = join(dataDir, dbFile);
  }
  const db = new DatabaseSync(file);
  // The composite primary key makes a same-day double check idempotent (INSERT OR IGNORE).
  db.exec(`
    CREATE TABLE IF NOT EXISTS habits (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS checks (
      habit_id INTEGER NOT NULL,
      date     TEXT NOT NULL,
      PRIMARY KEY (habit_id, date)
    );
  `);
  return db;
}

function checkedDates(db: DatabaseSync, habitId: number): string[] {
  const rows = db.prepare("SELECT date FROM checks WHERE habit_id = ?").all(habitId) as {
    date: string;
  }[];
  return rows.map((row) => row.date);
}

// All checks in one query, grouped by habit id — avoids one SELECT per habit when listing.
function checksByHabit(db: DatabaseSync): Map<number, string[]> {
  const rows = db.prepare("SELECT habit_id, date FROM checks").all() as {
    habit_id: number;
    date: string;
  }[];
  const grouped = new Map<number, string[]>();
  for (const row of rows) {
    const dates = grouped.get(row.habit_id);
    if (dates) dates.push(row.date);
    else grouped.set(row.habit_id, [row.date]);
  }
  return grouped;
}

function toHabit(row: HabitRow, dates: string[], today: string, window: string[]): Habit {
  const done = new Set(dates);
  return {
    id: row.id,
    name: row.name,
    streak: streak(dates, today),
    doneToday: done.has(today),
    // Bounded recent window (oldest first, ending today); reuse one window for the whole list.
    history: window.map((date) => ({ date, checked: done.has(date) })),
  };
}

export function listHabits(db: DatabaseSync, today: string): Habit[] {
  const rows = db.prepare("SELECT id, name FROM habits ORDER BY id").all() as HabitRow[];
  const grouped = checksByHabit(db);
  const window = recentDays(today, HISTORY_DAYS);
  return rows.map((row) => toHabit(row, grouped.get(row.id) ?? [], today, window));
}

export function addHabit(db: DatabaseSync, name: string, today: string): Habit {
  const row = db
    .prepare("INSERT INTO habits (name) VALUES (?) RETURNING id, name")
    .get(name) as HabitRow;
  return toHabit(row, [], today, recentDays(today, HISTORY_DAYS));
}

// Records today for the habit and returns it; null when the habit id is unknown.
export function checkHabit(db: DatabaseSync, id: number, today: string): Habit | null {
  const row = db.prepare("SELECT id, name FROM habits WHERE id = ?").get(id) as
    | HabitRow
    | undefined;
  if (!row) return null;
  db.prepare("INSERT OR IGNORE INTO checks (habit_id, date) VALUES (?, ?)").run(id, today);
  return toHabit(row, checkedDates(db, id), today, recentDays(today, HISTORY_DAYS));
}
