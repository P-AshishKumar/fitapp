import { expect, test } from "@playwright/test";
import { readRows, startPush } from "./helpers";
test("installed application restores and logs a workout without internet", async ({
  page,
  context,
}) => {
  test.skip(
    process.env.PLAYWRIGHT_PRODUCTION !== "1",
    "Run against npm run build && npm start to verify the production service worker.",
  );
  await startPush(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.getByLabel("Set 1 weight kg").fill("50");
  await page.getByLabel("Set 1 repetitions").fill("5");
  await page
    .getByRole("button", { name: "Complete set 1", exact: true })
    .click();
  await expect
    .poll(async () => {
      const rows = await readRows<{ complete: boolean }>(page, "workoutSets");
      return rows.filter((s) => s.complete).length;
    })
    .toBe(1);
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Push day", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Set 1 weight kg")).toHaveValue("50");
  await page.getByLabel("Set 2 weight kg").fill("50");
  await page.getByLabel("Set 2 repetitions").fill("5");
  await page
    .getByRole("button", { name: "Complete set 2", exact: true })
    .click();
  await expect
    .poll(async () => {
      const rows = await readRows<{ complete: boolean }>(page, "workoutSets");
      return rows.filter((s) => s.complete).length;
    })
    .toBe(2);
  await page
    .getByRole("button", { name: "Finish workout", exact: true })
    .click();
  await page.getByRole("button", { name: "Save workout", exact: true }).click();
  await expect(page.getByText("COMPLETED", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Push", exact: true }),
  ).toBeVisible();
  await context.setOffline(false);
});
