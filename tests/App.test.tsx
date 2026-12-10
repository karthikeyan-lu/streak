// @vitest-environment jsdom
// Page test: the server calls are replaced by fakes (vi.mock), so the test runs without a server.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { createHabit, fetchHabits, type Habit, type HabitHistory } from "../src/api";

// TST-009 fixture: 91 consecutive days ending 2026-12-10, oldest first (matches the server window).
// Built inside the factory so it is self-contained when Vitest hoists the mock.
vi.mock("../src/api", () => {
  const window91 = (done: string[]): HabitHistory[] => {
    const end = new Date(2026, 11, 10);
    const out: HabitHistory[] = [];
    for (let i = 90; i >= 0; i -= 1) {
      const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
      ).padStart(2, "0")}`;
      out.push({ date: iso, checked: done.includes(iso) });
    }
    return out;
  };
  return {
    fetchHabits: vi.fn(async () => [
      {
        id: 1,
        name: "Read",
        streak: 3,
        doneToday: false,
        history: window91(["2026-12-08", "2026-12-09", "2026-12-10"]),
      },
    ]),
    createHabit: vi.fn(async (name: string) => ({
      id: 2,
      name,
      streak: 0,
      doneToday: false,
      history: window91([]),
    })),
    checkHabit: vi.fn(async (id: number) => ({
      id,
      name: "Read",
      streak: 4,
      doneToday: true,
      history: window91(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]),
    })),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("App", () => {
  it("shows a loading state before the habits arrive", async () => {
    const fetch = vi.mocked(fetchHabits);
    let resolveFetch!: (habits: Habit[]) => void;
    fetch.mockImplementationOnce(() => new Promise<Habit[]>((resolve) => (resolveFetch = resolve)));

    render(<App />);
    // TST-007 (UI polish) — the loading state is announced while the first fetch is pending.
    expect(screen.getByRole("status").textContent).toContain("Loading");
    expect(screen.queryByText("Read")).toBeNull();

    resolveFetch([]);
    expect(await screen.findByText("No habits yet — add your first one")).toBeTruthy();
  });

  it("shows the empty state when there are no habits", async () => {
    vi.mocked(fetchHabits).mockResolvedValueOnce([]);
    render(<App />);
    expect(await screen.findByText("No habits yet — add your first one")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders each habit as a card with a streak badge and a heatmap", async () => {
    const { container } = render(<App />);
    expect(await screen.findByRole("heading", { name: "Read" })).toBeTruthy();
    expect(screen.getByText("3-day streak")).toBeTruthy();
    expect(screen.getByText("Not yet today")).toBeTruthy();

    // TST-009 — the heatmap has one cell per history day (91), and only the seeded days are filled.
    const cells = container.querySelectorAll("[data-date]");
    expect(cells).toHaveLength(91);
    expect(container.querySelectorAll('[data-date][data-checked="true"]')).toHaveLength(3);
    // each cell carries the date in its tooltip (why a cell is drawn)
    expect((cells[0] as HTMLElement).getAttribute("title")).toMatch(/^\d{4}-\d{2}-\d{2} — /);
    expect((cells[0] as HTMLElement).getAttribute("data-date")).toBe("2026-09-11");
    // the grid is exposed as one labelled image for assistive tech
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("3 of the last 91 days");
  });

  it("adds a habit from the form, enabled only once a name is typed", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Read" });

    const input = screen.getByLabelText("Habit name");
    const add = screen.getByRole("button", { name: "Add habit" }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);

    fireEvent.change(input, { target: { value: "Exercise" } });
    expect(add.disabled).toBe(false);
    fireEvent.click(add);

    expect(await screen.findByRole("heading", { name: "Exercise" })).toBeTruthy();
  });

  it("rejects an over-long name inline without calling the API", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Read" });

    fireEvent.change(screen.getByLabelText("Habit name"), {
      target: { value: "x".repeat(51) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add habit" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/50 characters/);
    expect(vi.mocked(createHabit)).not.toHaveBeenCalled();
  });

  it("checks a habit off today and disables the control", async () => {
    // TST-007 / RVW-008 — the accessible name stays aligned with the visible label.
    const { container } = render(<App />);
    const button = await screen.findByRole("button", { name: /Check today for Read/i });
    expect((button as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(button);

    const after = (await screen.findByRole("button", {
      name: /Done today for Read/i,
    })) as HTMLButtonElement;
    expect(after.disabled).toBe(true);
    expect(after.textContent).toBe("Done today ✓");
    expect(screen.getByText("Checked today")).toBeTruthy();
    expect(screen.getByText("4-day streak")).toBeTruthy();
    // the heatmap reflects the fourth checked day
    expect(container.querySelectorAll('[data-date][data-checked="true"]')).toHaveLength(4);
  });

  it("ignores a second submit while the first create is in flight", async () => {
    // RVW-009 — no duplicate habit from a double submit.
    const create = vi.mocked(createHabit);
    let resolveCreate!: (habit: Habit) => void;
    create.mockImplementationOnce(() => new Promise<Habit>((resolve) => (resolveCreate = resolve)));

    render(<App />);
    await screen.findByRole("heading", { name: "Read" });
    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Meditate" } });

    fireEvent.click(screen.getByRole("button", { name: "Add habit" }));
    const pending = screen.getByRole("button", { name: /Adding/i }) as HTMLButtonElement;
    expect(pending.disabled).toBe(true);

    fireEvent.click(pending); // a disabled control cannot submit a second time
    resolveCreate({ id: 9, name: "Meditate", streak: 0, doneToday: false, history: [] });

    expect(await screen.findByRole("heading", { name: "Meditate" })).toBeTruthy();
    expect(create).toHaveBeenCalledTimes(1);
  });
});
