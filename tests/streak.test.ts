import { describe, expect, it } from "vitest";
import { localDay, streak, todayLocal } from "../server/streak";

const TODAY = "2026-12-10";

describe("streak()", () => {
  it("is 0 for a habit never checked off", () => {
    expect(streak([], TODAY)).toBe(0);
    // TST-001 — today absent from a non-empty list is still 0.
    expect(streak(["2026-12-09"], TODAY)).toBe(0);
  });

  it("is 1 when only today is done", () => {
    // TST-002 — a duplicated today must not count twice.
    expect(streak([TODAY], TODAY)).toBe(1);
    expect(streak([TODAY, TODAY], TODAY)).toBe(1);
  });

  it("is 2 for two consecutive days ending today", () => {
    // TST-003
    expect(streak(["2026-12-09", "2026-12-10"], TODAY)).toBe(2);
  });

  it("stops at a gap", () => {
    // TST-004 — done today but not yesterday -> 1; a run ending yesterday -> 0.
    expect(streak(["2026-12-08", "2026-12-10"], TODAY)).toBe(1);
    expect(streak(["2026-12-08", "2026-12-09"], TODAY)).toBe(0);
  });

  it("crosses a month boundary", () => {
    expect(streak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });

  it("crosses a year boundary", () => {
    // RVW-004 — a run spanning New Year's Eve still counts both days.
    expect(streak(["2026-12-31", "2027-01-01"], "2027-01-01")).toBe(2);
  });
});

describe("local date helpers", () => {
  it("formats a date as a local YYYY-MM-DD", () => {
    expect(localDay(new Date(2026, 11, 10))).toBe("2026-12-10");
    expect(localDay(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("treats todayLocal() as the local calendar date", () => {
    expect(todayLocal()).toBe(localDay(new Date()));
  });
});
