import { expect, type Page } from "@playwright/test";
import type { ActiveTimer, WorkoutSession } from "../../src/types";

/** Read-only assertions against the same IndexedDB stores used by the UI. */
export async function readRows<T>(page: Page, storeName: string): Promise<T[]> {
  return page.evaluate(async (name) => {
    return new Promise<unknown[]>((resolve, reject) => {
      const opening = indexedDB.open("fittrack");
      opening.onerror = () =>
        reject(new Error("Unable to open the application database."));
      opening.onsuccess = () => {
        const database = opening.result;
        const transaction = database.transaction(name, "readonly");
        const request = transaction.objectStore(name).getAll();
        request.onsuccess = () => resolve(request.result as unknown[]);
        request.onerror = () => reject(new Error(`Unable to read ${name}.`));
        transaction.oncomplete = () => database.close();
      };
    });
  }, storeName) as Promise<T[]>;
}

export async function startPush(page: Page) {
  await page.goto("/routines/push");
  await expect(
    page.getByRole("heading", { name: "Push", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start workout", exact: true })
    .click();
  await expect(page).toHaveURL(/\/workout\/active$/);
  await expect(
    page.getByRole("heading", { name: "Push day", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Barbell bench press", exact: true }),
  ).toBeVisible();
}

export async function completeFirstSet(
  page: Page,
  weight = 60,
  reps = 6,
  rir = 2,
) {
  await page
    .getByRole("spinbutton", { name: "Set 1 weight kg", exact: true })
    .fill(String(weight));
  await page
    .getByRole("spinbutton", { name: "Set 1 repetitions", exact: true })
    .fill(String(reps));
  await page
    .getByRole("spinbutton", { name: "Set 1 RIR", exact: true })
    .fill(String(rir));
  await page
    .getByRole("button", { name: "Complete set 1", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Mark set 1 incomplete", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Set 1 weight kg", exact: true }),
  ).toBeDisabled();
}

export async function activeSession(page: Page) {
  const rows = await readRows<WorkoutSession>(page, "sessions");
  return rows.find((session) => session.status !== "completed");
}

export async function currentRestTimer(page: Page) {
  return (await readRows<ActiveTimer>(page, "timers")).find(
    (timer) => timer.id === "rest",
  );
}

export async function saveWorkout(page: Page) {
  await page
    .getByRole("button", { name: "Finish workout", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Finish strong",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: "Save workout", exact: true })
    .click();
  await expect(page).toHaveURL(/\/history\/[^/]+$/);
  await expect(page.getByText("COMPLETED", { exact: true })).toBeVisible();
  return page.url().split("/").at(-1)!;
}

// Shared name for the production-only offline suite.
export const readTable = readRows;
