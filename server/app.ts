// The JSON API. Add a route: one more app.get / app.post here, with its test in tests/api.test.ts.
import express from "express";
import type { DatabaseSync } from "node:sqlite";
import { addHabit, checkHabit, listHabits } from "./db.js";
import { todayLocal } from "./streak.js";

// `today` is injectable so the tests can pin a fixed date (like the calculator's createApp pattern).
export type AppOptions = { today?: () => string };

export function createApp(db: DatabaseSync, options: AppOptions = {}) {
  const today = options.today ?? todayLocal;
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/habits", (_req, res) => {
    res.json(listHabits(db, today()));
  });

  app.post("/api/habits", (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (name.length < 1 || name.length > 50) {
      res.status(400).json({ error: "name must have 1 to 50 characters" });
      return;
    }
    res.status(201).json(addHabit(db, name));
  });

  app.post("/api/habits/:id/check", (req, res) => {
    const id = Number(req.params.id);
    const habit = Number.isInteger(id) ? checkHabit(db, id, today()) : null;
    if (!habit) {
      res.status(404).json({ error: "habit not found" });
      return;
    }
    res.json(habit);
  });

  return app;
}
