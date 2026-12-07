import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import type { WorkoutSession } from "../../src/types";
import type { FitTrackBackup } from "../../src/lib/validation/backup";
import { completeFirstSet, readRows, saveWorkout, startPush } from "./helpers";

async function exportJSON(page: Page) {
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON", exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(
    /^fittrack-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const filePath = await download.path();
  if (!filePath)
    throw new Error("The browser did not provide the downloaded backup.");
  return {
    filePath,
    backup: JSON.parse(await readFile(filePath, "utf8")) as FitTrackBackup,
  };
}

test("exports a valid private backup, previews it, and restores only after confirmation", async ({
  page,
}) => {
  await startPush(page);
  await completeFirstSet(page, 65, 6, 2);
  const historyId = await saveWorkout(page);
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Train your way.", exact: true }),
  ).toBeVisible();
  const { filePath, backup } = await exportJSON(page);
  expect(backup.application).toBe("FitTrack");
  expect(backup.version).toBe(2);
  expect(backup.data.sessions).toHaveLength(1);
  expect(backup.data.sessions[0].id).toBe(historyId);
  expect(backup.data.sessions[0].exercises[0].sets[0]).toMatchObject({
    complete: true,
    weightKg: 65,
    reps: 6,
  });

  await page
    .getByRole("button", { name: "Clear local data", exact: true })
    .click();
  const clear = page.getByRole("dialog", {
    name: "Permanently clear local data",
    exact: true,
  });
  await expect(
    clear.getByRole("button", { name: "Delete local data", exact: true }),
  ).toBeDisabled();
  await clear
    .getByRole("textbox", { name: "Type DELETE to confirm", exact: true })
    .fill("DELETE");
  await clear
    .getByRole("button", { name: "Delete local data", exact: true })
    .click();
  await expect(clear).toBeHidden();
  await expect
    .poll(async () => (await readRows(page, "sessions")).length)
    .toBe(0);
  await page.goto("/history");
  await expect(
    page.getByRole("heading", {
      name: "An unwritten training story",
      exact: true,
    }),
  ).toBeVisible();

  await page.goto("/settings");
  await page
    .getByLabel("Choose FitTrack backup", { exact: true })
    .setInputFiles(filePath);
  const preview = page.getByRole("dialog", {
    name: "Restore this backup?",
    exact: true,
  });
  await expect(preview).toBeVisible();
  await expect(
    preview.getByText("completed workouts", { exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("button", { name: "Replace and restore", exact: true }),
  ).toBeDisabled();
  // Parsing and previewing a backup must never modify the existing database.
  expect(await readRows(page, "sessions")).toEqual([]);
  await preview
    .getByRole("checkbox", {
      name: "I understand that this will replace my current local data.",
      exact: true,
    })
    .check();
  await preview
    .getByRole("button", { name: "Replace and restore", exact: true })
    .click();
  await expect(preview).toBeHidden();
  await expect
    .poll(async () =>
      (await readRows<WorkoutSession>(page, "sessions")).some(
        (s) => s.id === historyId && s.status === "completed",
      ),
    )
    .toBe(true);
  await page.goto(`/history/${historyId}`);
  await expect(
    page.getByRole("heading", { name: "Push", exact: true }),
  ).toBeVisible();
  const restored = (await readRows<WorkoutSession>(page, "sessions"))[0];
  expect(restored.exercises[0].sets[0]).toMatchObject({
    complete: true,
    weightKg: 65,
    reps: 6,
  });
});

test("invalid backup versions and malformed JSON are rejected without changing saved fitness data", async ({
  page,
}) => {
  await startPush(page);
  await completeFirstSet(page, 50, 5, 3);
  await saveWorkout(page);
  await page.goto("/settings");
  const { backup } = await exportJSON(page);
  const original = await readRows<WorkoutSession>(page, "sessions");
  const picker = page.getByLabel("Choose FitTrack backup", { exact: true });
  await picker.setInputFiles({
    name: "unsupported-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...backup, version: 999 })),
  });
  await expect(page.getByRole("alert")).toContainText("Invalid backup");
  await expect(
    page.getByRole("dialog", { name: "Restore this backup?", exact: true }),
  ).toBeHidden();
  expect(await readRows<WorkoutSession>(page, "sessions")).toEqual(original);
  await picker.setInputFiles({
    name: "broken-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from("{invalid JSON"),
  });
  await expect(page.getByRole("alert")).toContainText(
    "Choose a valid FitTrack JSON backup.",
  );
  expect(await readRows<WorkoutSession>(page, "sessions")).toEqual(original);
});

test("CSV export includes actual completed sets, canonical load, and safe note escaping", async ({
  page,
}) => {
  await startPush(page);
  await page
    .getByRole("textbox", { name: "Exercise notes", exact: true })
    .fill("=SUM(1,2)");
  await completeFirstSet(page, 60, 6, 2);
  await saveWorkout(page);
  await page.goto("/settings");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV", exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("fittrack-workout-history.csv");
  const path = await download.path();
  if (!path) throw new Error("The browser did not provide the exported CSV.");
  const csv = await readFile(path, "utf8");
  expect(csv).toContain('"Weight kg (added load or assistance as labeled)"');
  expect(csv).toContain('"Push"');
  expect(csv).toContain('"Barbell bench press"');
  expect(csv).toContain('"weight-reps","working","both","60","6"');
  expect(csv).toContain('"\'=SUM(1,2)"');
  expect(csv).not.toContain("Incline dumbbell press");
  expect(csv.split("\r\n")).toHaveLength(2);
});
