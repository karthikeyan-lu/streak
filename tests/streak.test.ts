import { describe, expect, it } from "vitest";
import { localDay, recentDays, streak, todayLocal } from "../server/streak";
import { weekday } from "../src/App";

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

describe("weekday()", () => {
  it("returns the local weekday of a YYYY-MM-DD day (0 = Sunday)", () => {
    // RVW-016 — the row-placement helper used to align the heatmap columns by week.
    expect(weekday("2026-12-10")).toBe(4); // Thursday
    expect(weekday("2026-09-11")).toBe(5); // Friday
    expect(weekday("2026-12-06")).toBe(0); // Sunday
    expect(weekday("2026-12-07")).toBe(1); // Monday
  });
});

describe("recentDays()", () => {
  it("returns the window oldest first, ending today", () => {
    // TST-009 — the bounded recent window backing the heatmap.
    const window = recentDays(TODAY, 91);
    expect(window).toHaveLength(91);
    expect(window[0]).toBe("2026-09-11"); // TODAY - 90 days
    expect(window[window.length - 1]).toBe(TODAY);
  });

  it("is consecutive, day by day", () => {
    const window = recentDays(TODAY, 91);
    for (let i = 1; i < window.length; i += 1) {
      const [y, m, d] = window[i - 1].split("-").map(Number);
      expect(localDay(new Date(y, m - 1, d + 1))).toBe(window[i]);
    }
  });

  it("handles a one-day window and a month boundary", () => {
    expect(recentDays(TODAY, 1)).toEqual([TODAY]);
    expect(recentDays("2026-12-01", 2)).toEqual(["2026-11-30", "2026-12-01"]);
    expect(recentDays(TODAY, 0)).toEqual([]);
  });
});
