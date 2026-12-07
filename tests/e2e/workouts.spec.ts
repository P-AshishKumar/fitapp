import { test, expect } from "@playwright/test";
import type { WorkoutSession } from "../../src/types";
import {
  activeSession,
  completeFirstSet,
  currentRestTimer,
  readRows,
  saveWorkout,
  startPush,
} from "./helpers";

// Each test receives a fresh browser context, including empty IndexedDB history.
test("starts a real workout, commits a completed set, and restores it after refresh", async ({
  page,
}) => {
  await startPush(page);
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toHaveValue("0");
  await completeFirstSet(page, 60, 6, 2);
  await expect
    .poll(async () => {
      const session = await activeSession(page);
      const set = session?.exercises[0].sets[0];
      return {
        name: session?.name,
        complete: set?.complete,
        weight: set?.weightKg,
        reps: set?.reps,
        rir: set?.rir,
      };
    })
    .toEqual({ name: "Push", complete: true, weight: 60, reps: 6, rir: 2 });
  const before = await activeSession(page);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Push day", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toHaveValue("60");
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 repetitions", exact: true }),
  ).toHaveValue("6");
  await expect(
    page.getByRole("button", { name: "Mark set 1 incomplete", exact: true }),
  ).toBeVisible();
  expect((await activeSession(page))?.id).toBe(before?.id);
  await page.goto("/");
  await page.getByRole("link", { name: "Resume workout", exact: true }).click();
  await expect(page).toHaveURL(/\/workout\/active$/);
  await expect(
    page.getByRole("button", { name: "Mark set 1 incomplete", exact: true }),
  ).toBeVisible();
});

test("automatically starts rest and persists pause, adjustments, resume, and skip", async ({
  page,
}) => {
  await startPush(page);
  await completeFirstSet(page);
  const timer = page.getByRole("complementary", {
    name: "Rest timer",
    exact: true,
  });
  await expect(timer).toBeVisible();
  await expect
    .poll(async () => (await currentRestTimer(page))?.status)
    .toBe("running");
  await timer
    .getByRole("button", { name: "Pause rest timer", exact: true })
    .click();
  await expect
    .poll(async () => (await currentRestTimer(page))?.status)
    .toBe("paused");
  const paused = await currentRestTimer(page);
  expect(paused?.pausedRemaining).toBeGreaterThan(165);
  expect(paused?.pausedRemaining).toBeLessThanOrEqual(180);
  const remaining = paused!.pausedRemaining!;
  await timer
    .getByRole("button", { name: "Add 30 seconds", exact: true })
    .click();
  await expect
    .poll(async () => (await currentRestTimer(page))?.pausedRemaining)
    .toBe(remaining + 30);
  await timer
    .getByRole("button", { name: "Add 15 seconds", exact: true })
    .click();
  await expect
    .poll(async () => (await currentRestTimer(page))?.pausedRemaining)
    .toBe(remaining + 45);
  await timer
    .getByRole("button", { name: "Subtract 15 seconds", exact: true })
    .click();
  await expect
    .poll(async () => (await currentRestTimer(page))?.pausedRemaining)
    .toBe(remaining + 30);
  await page.reload();
  await expect(page.getByText("Rest paused", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Resume rest timer", exact: true })
    .click();
  await expect
    .poll(async () => (await currentRestTimer(page))?.status)
    .toBe("running");
  const running = await currentRestTimer(page);
  expect(running?.pausedRemaining).toBeUndefined();
  expect(running!.endsAt).toBeGreaterThan(Date.now());
  await page.getByRole("button", { name: "Skip rest", exact: true }).click();
  await expect(page.getByTestId("rest-timer")).toBeHidden();
  await expect
    .poll(async () => (await currentRestTimer(page))?.status)
    .toBe("done");
});

test("pauses and resumes the workout independently of saved set data", async ({
  page,
}) => {
  await startPush(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toBeDisabled();
  await expect
    .poll(async () => (await activeSession(page))?.status)
    .toBe("paused");
  const paused = await activeSession(page);
  expect(paused?.pausedAt).toBeGreaterThan(0);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toBeEnabled();
  await expect
    .poll(async () => (await activeSession(page))?.status)
    .toBe("active");
  expect((await activeSession(page))?.pausedAt).toBeUndefined();
});

test("converts kg and lb at input boundaries while preserving canonical kg", async ({
  page,
}) => {
  await startPush(page);
  await page
    .getByRole("spinbutton", { name: "Set 1 weight kg", exact: true })
    .fill("60");
  await expect
    .poll(
      async () => (await activeSession(page))?.exercises[0].sets[0].weightKg,
    )
    .toBe(60);
  await page
    .getByRole("combobox", { name: "Weight unit", exact: true })
    .selectOption("lb");
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight lb", exact: true }),
  ).toHaveValue("132.28");
  await page
    .getByRole("spinbutton", { name: "Set 1 weight lb", exact: true })
    .fill("135");
  await expect
    .poll(async () => {
      const kg =
        (await activeSession(page))?.exercises[0].sets[0].weightKg ?? 0;
      return Math.round(kg * 1000);
    })
    .toBe(Math.round((135 / 2.2046226218) * 1000));
  await page
    .getByRole("combobox", { name: "Weight unit", exact: true })
    .selectOption("kg");
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toHaveValue("61.23");
  await page.reload();
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toHaveValue("61.23");
});

test("saves history and records, preserves snapshots after routine edits, and shows previous performance", async ({
  page,
}) => {
  await startPush(page);
  await completeFirstSet(page, 60, 6, 2);
  const historyId = await saveWorkout(page);
  await expect(
    page.getByRole("heading", { name: "Push", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Barbell bench press", exact: true }),
  ).toBeVisible();
  const saved = (await readRows<WorkoutSession>(page, "sessions")).find(
    (s) => s.id === historyId,
  )!;
  expect(saved.status).toBe("completed");
  expect(saved.exercises[0].sets[0]).toMatchObject({
    weightKg: 60,
    reps: 6,
    complete: true,
  });
  await expect
    .poll(async () => (await readRows(page, "records")).length)
    .toBeGreaterThan(0);
  await page.goto("/history");
  await expect(
    page.getByRole("link").filter({
      has: page.getByRole("heading", { name: "Push", exact: true }),
    }),
  ).toBeVisible();
  await page.goto("/routines/push");
  await page.getByRole("button", { name: "Edit routine", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Routine name", exact: true })
    .fill("Push revised");
  await page
    .getByRole("spinbutton", { name: "Exercise 1 set 1 weightKg", exact: true })
    .fill("40");
  await page.getByRole("button", { name: "Save routine", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Push revised", exact: true }),
  ).toBeVisible();
  await page.goto(`/history/${historyId}`);
  await expect(
    page.getByRole("heading", { name: "Push", exact: true }),
  ).toBeVisible();
  expect(
    (await readRows<WorkoutSession>(page, "sessions")).find(
      (s) => s.id === historyId,
    )?.routineSnapshot.name,
  ).toBe("Push");
  expect(
    (await readRows<WorkoutSession>(page, "sessions")).find(
      (s) => s.id === historyId,
    )?.exercises[0].sets[0].weightKg,
  ).toBe(60);
  await page.goto("/routines/push");
  await page
    .getByRole("button", { name: "Start workout", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Push revised day", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".set-table tbody tr").first().locator(".previous-cell"),
  ).toHaveText("60 × 6");
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toHaveValue("60");
});

test("requires confirmation before discarding and removes only the unfinished session", async ({
  page,
}) => {
  await startPush(page);
  await completeFirstSet(page);
  await page
    .getByRole("button", { name: "Discard workout", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Discard this workout?",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: "Keep workout", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Push day", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Discard workout", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Discard this workout?", exact: true })
    .getByRole("button", { name: "Discard workout", exact: true })
    .click();
  await expect(page).toHaveURL(/\/workout$/);
  await expect
    .poll(async () => (await readRows(page, "sessions")).length)
    .toBe(0);
  await expect
    .poll(async () => (await readRows(page, "workoutSets")).length)
    .toBe(0);
});
