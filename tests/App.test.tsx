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

    // TST-009 — one cell per history day (91), oldest first; geometry checked, not just counts.
    const cells = Array.from(container.querySelectorAll("[data-date]")) as HTMLElement[];
    expect(cells).toHaveLength(91);
    const dates = cells.map((c) => c.dataset.date as string);
    const iso = (d: Date): string =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
      ).padStart(2, "0")}`;
    // the data-dates are strictly increasing and consecutive, exactly one day apart
    for (let i = 1; i < dates.length; i += 1) {
      const [y, m, d] = dates[i - 1].split("-").map(Number);
      expect(dates[i]).toBe(iso(new Date(y, m - 1, d + 1)));
    }
    expect(dates[0]).toBe("2026-09-11"); // today − 90 days
    expect(dates[90]).toBe("2026-12-10"); // the last cell is the server's today

    // the checked cells are exactly the seeded days, in order
    const checked = Array.from(
      container.querySelectorAll('[data-date][data-checked="true"]'),
    ) as HTMLElement[];
    expect(checked.map((c) => c.dataset.date)).toEqual([
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
    ]);

    // each cell carries the date in its tooltip (why a cell is drawn)
    expect(cells[0].getAttribute("title")).toMatch(/^\d{4}-\d{2}-\d{2} — /);
    // the grid is exposed as one labelled image for assistive tech, mentioning the streak
    const label = screen.getByRole("img").getAttribute("aria-label") ?? "";
    expect(label).toContain("3 of the last 91 days");
    expect(label).toContain("3-day streak");
    // a non-colour legend is present alongside the grid
    expect(screen.getByText(/less/)).toBeTruthy();
    expect(screen.getByText(/more/)).toBeTruthy();
  });

  it("shows a dedicated load error with a working Retry when the initial fetch rejects", async () => {
    // RVW-011 / RVW-017 — a failed initial load must not masquerade as the empty state.
    const fetch = vi.mocked(fetchHabits);
    fetch.mockRejectedValueOnce(new Error("GET /api/habits: 500"));

    render(<App />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/couldn't load/i);
    expect(screen.queryByText("No habits yet — add your first one")).toBeNull();

    // Retry re-fetches; a successful second load shows the habits.
    fetch.mockResolvedValueOnce([
      { id: 1, name: "Read", streak: 3, doneToday: false, history: [] },
    ]);
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    expect(await screen.findByRole("heading", { name: "Read" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("keeps the add form disabled until the initial fetch completes (no dropped habit)", async () => {
    // RVW-018 — a habit cannot be created while the initial load is still in flight.
    const fetch = vi.mocked(fetchHabits);
    let resolveFetch!: (habits: Habit[]) => void;
    fetch.mockImplementationOnce(() => new Promise<Habit[]>((resolve) => (resolveFetch = resolve)));

    render(<App />);

    const input = screen.getByLabelText("Habit name") as HTMLInputElement;
    const add = screen.getByRole("button", { name: "Add habit" }) as HTMLButtonElement;
    expect(input.disabled).toBe(true);
    expect(add.disabled).toBe(true);
    fireEvent.change(input, { target: { value: "Exercise" } });
    expect(add.disabled).toBe(true); // still disabled: the load has not finished

    resolveFetch([]);
    await screen.findByText("No habits yet — add your first one");
    expect(input.disabled).toBe(false);
    expect(add.disabled).toBe(false);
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
    // RVW-019 — a zero streak shows a neutral label, not the "Start today" CTA
    expect(screen.getByText("No streak yet")).toBeTruthy();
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
