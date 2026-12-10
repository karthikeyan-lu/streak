// @vitest-environment jsdom
// Page test: the server calls are replaced by fakes (vi.mock), so the test runs without a server.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { createHabit, type Habit } from "../src/api";

vi.mock("../src/api", () => ({
  fetchHabits: vi.fn(async () => [{ id: 1, name: "Read", streak: 3, doneToday: false }]),
  createHabit: vi.fn(async (name: string) => ({ id: 2, name, streak: 0, doneToday: false })),
  checkHabit: vi.fn(async (id: number) => ({ id, name: "Read", streak: 4, doneToday: true })),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("App", () => {
  it("lists the habits with their streak", async () => {
    // TST-007 / RVW-007 — the streak is real text, not an aria-label on a role-less span.
    render(<App />);
    expect(await screen.findByText("Read")).toBeTruthy();
    expect(screen.getByText("3 days").textContent).toBe("3 days");
  });

  it("adds a habit from the form", async () => {
    // TST-007
    render(<App />);
    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Exercise" } });
    fireEvent.click(screen.getByRole("button", { name: "Add habit" }));
    expect(await screen.findByText("Exercise")).toBeTruthy();
  });

  it("checks a habit off today and disables the control", async () => {
    // TST-007 / RVW-008 — the accessible name stays aligned with the visible label.
    render(<App />);
    const button = await screen.findByRole("button", { name: /Check today for Read/i });
    expect((button as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(button);

    const after = (await screen.findByRole("button", {
      name: /Done today for Read/i,
    })) as HTMLButtonElement;
    expect(after.disabled).toBe(true);
    expect(after.textContent).toBe("Done today");
    expect(screen.getByText("4 days").textContent).toBe("4 days");
  });

  it("ignores a second submit while the first create is in flight", async () => {
    // RVW-009 — no duplicate habit from a double submit.
    const create = vi.mocked(createHabit);
    let resolveCreate!: (habit: Habit) => void;
    create.mockImplementationOnce(() => new Promise<Habit>((resolve) => (resolveCreate = resolve)));

    render(<App />);
    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Meditate" } });

    fireEvent.click(screen.getByRole("button", { name: "Add habit" }));
    const pending = screen.getByRole("button", { name: /Adding/i }) as HTMLButtonElement;
    expect(pending.disabled).toBe(true);

    fireEvent.click(pending); // a disabled control cannot submit a second time
    resolveCreate({ id: 9, name: "Meditate", streak: 0, doneToday: false });

    expect(await screen.findByText("Meditate")).toBeTruthy();
    expect(create).toHaveBeenCalledTimes(1);
  });
});
