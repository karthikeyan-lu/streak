// The database: one SQLite file, $DATA_DIR/$DB_FILE (default app.db; /data on the server, ./data on your laptop).
// node:sqlite is built into Node 22: no native module to compile, it runs on ARM64 as is.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { streak } from "./streak.js";

export type Habit = { id: number; name: string; streak: number; doneToday: boolean };
type HabitRow = { id: number; name: string };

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

function toHabit(db: DatabaseSync, row: HabitRow, today: string): Habit {
  const dates = checkedDates(db, row.id);
  return {
    id: row.id,
    name: row.name,
    streak: streak(dates, today),
    doneToday: dates.includes(today),
  };
}

export function listHabits(db: DatabaseSync, today: string): Habit[] {
  const rows = db.prepare("SELECT id, name FROM habits ORDER BY id").all() as HabitRow[];
  return rows.map((row) => toHabit(db, row, today));
}

export function addHabit(db: DatabaseSync, name: string): Habit {
  const row = db
    .prepare("INSERT INTO habits (name) VALUES (?) RETURNING id, name")
    .get(name) as HabitRow;
  return { id: row.id, name: row.name, streak: 0, doneToday: false };
}

// Records today for the habit and returns it; null when the habit id is unknown.
export function checkHabit(db: DatabaseSync, id: number, today: string): Habit | null {
  const row = db.prepare("SELECT id, name FROM habits WHERE id = ?").get(id) as
    | HabitRow
    | undefined;
  if (!row) return null;
  db.prepare("INSERT OR IGNORE INTO checks (habit_id, date) VALUES (?, ?)").run(id, today);
  return toHabit(db, row, today);
}
