// API tests: a fresh in-memory database for each test, no server to start.
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createApp } from "../server/app";
import { listHabits, openDb } from "../server/db";
import { localDay } from "../server/streak";

let db: DatabaseSync;
let app: ReturnType<typeof createApp>;
let today: string;

beforeEach(() => {
  today = "2026-12-10";
  db = openDb(":memory:");
  app = createApp(db, { today: () => today });
});

describe("habits API", () => {
  it("starts empty", async () => {
    const res = await request(app).get("/api/habits");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("adds a habit and lists it", async () => {
    // TST-005
    const created = await request(app).post("/api/habits").send({ name: "Read" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "Read", streak: 0, doneToday: false });

    const res = await request(app).get("/api/habits");
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe("Read");
  });

  it("trims the name", async () => {
    const created = await request(app).post("/api/habits").send({ name: "  Read  " });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe("Read");
  });

  it("refuses an empty or too-long name without side effects", async () => {
    // TST-005
    const empty = await request(app).post("/api/habits").send({ name: "   " });
    expect(empty.status).toBe(400);
    expect(empty.body.error).toBeTruthy();

    const long = await request(app).post("/api/habits").send({ name: "x".repeat(51) });
    expect(long.status).toBe(400);
    expect(long.body.error).toBeTruthy();

    expect(await listHabits(db, today)).toHaveLength(0);
  });

  it("checks off today and is idempotent", async () => {
    // TST-006
    const habit = (await request(app).post("/api/habits").send({ name: "Read" })).body;

    const first = await request(app).post(`/api/habits/${habit.id}/check`);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ streak: 1, doneToday: true });

    const second = await request(app).post(`/api/habits/${habit.id}/check`);
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ streak: 1, doneToday: true });

    const count = db
      .prepare("SELECT COUNT(*) AS n FROM checks WHERE habit_id = ?")
      .get(habit.id) as { n: number };
    expect(count.n).toBe(1);
  });

  it("lists streak + doneToday across consecutive days", async () => {
    // TST-006
    const habit = (await request(app).post("/api/habits").send({ name: "Read" })).body;
    today = "2026-12-09";
    await request(app).post(`/api/habits/${habit.id}/check`);
    today = "2026-12-10";
    await request(app).post(`/api/habits/${habit.id}/check`);

    const res = await request(app).get("/api/habits");
    expect(res.body[0]).toMatchObject({ id: habit.id, name: "Read", streak: 2, doneToday: true });
  });

  it("returns 404 for an unknown habit", async () => {
    // TST-006
    const res = await request(app).post("/api/habits/999/check");
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });

  it("keeps habits and checks across a new app on the same database", async () => {
    // REQ-004 — persistence: a fresh app instance reading the same DB sees the same state.
    const habit = (await request(app).post("/api/habits").send({ name: "Read" })).body;
    await request(app).post(`/api/habits/${habit.id}/check`);

    const reopened = createApp(db, { today: () => today });
    const res = await request(reopened).get("/api/habits");
    expect(res.body[0]).toMatchObject({ name: "Read", streak: 1, doneToday: true });
  });

  it("computes 50 habits x 365 days in under 200 ms", async () => {
    // TST-008 / REQ-101
    const insertHabit = db.prepare("INSERT INTO habits (name) VALUES (?) RETURNING id");
    const insertCheck = db.prepare("INSERT OR IGNORE INTO checks (habit_id, date) VALUES (?, ?)");

    const cursor = new Date(2026, 11, 10);
    const dates: string[] = [];
    for (let i = 0; i < 365; i++) {
      dates.push(localDay(cursor));
      cursor.setDate(cursor.getDate() - 1);
    }

    for (let h = 0; h < 50; h++) {
      const row = insertHabit.get(`Habit ${h}`) as { id: number };
      for (const date of dates) insertCheck.run(row.id, date);
    }

    const start = performance.now();
    const habits = listHabits(db, "2026-12-10");
    const elapsed = performance.now() - start;

    expect(habits).toHaveLength(50);
    expect(habits.every((h) => h.streak === 365)).toBe(true);
    expect(elapsed).toBeLessThan(200);
  });
});
