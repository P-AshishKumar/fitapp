import { expect, test } from "@playwright/test";
import { completeFirstSet, startPush } from "./helpers";

test.use({ viewport: { width: 412, height: 919 }, isMobile: true, hasTouch: true });

test("timer enables vibration and displays a completion alert on a phone", async ({ page }) => {
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    Object.defineProperty(window, "__vibrations", { value: calls });
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: (pattern: unknown) => { calls.push(pattern); return true; } });
  });
  await page.clock.install();
  await startPush(page);
  await completeFirstSet(page);
  await page.getByRole("button", { name: "Enable vibration" }).click();
  const controls = page.getByTestId("rest-timer");
  await expect(controls).toBeVisible();
  const size = await controls.boundingBox();
  expect(size!.x).toBeGreaterThanOrEqual(0);
  expect(size!.x + size!.width).toBeLessThanOrEqual(412);
  await page.clock.fastForward(181000);
  await expect(page.getByRole("alert").filter({ hasText: "Rest complete" })).toBeVisible();
  const calls = await page.evaluate(() => (window as unknown as { __vibrations: unknown[] }).__vibrations);
  expect(calls.length).toBeGreaterThanOrEqual(2);
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Rest complete" })).toBeHidden();
});

test("exercise demonstration loops without player controls", async ({ page }) => {
  await page.goto("/exercises/back-squat");
  const video = page.locator("video[aria-label='Barbell back squat demonstration']");
  await expect(video).toBeVisible();
  await expect(video).toHaveJSProperty("loop", true);
  await expect(page.getByRole("button", { name: "Pause demonstration" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("warm-up is inline and fits the phone screen", async ({ page }) => {
  await page.goto("/routines/pull");
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await page.getByRole("button", { name: "Guided warm-up" }).click();
  const guide = page.getByTestId("workout-guide");
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("heading", { name: "Warm-up guide" })).toBeVisible();
  await expect(guide.getByAltText("Illustration of Rowing machine")).toBeVisible();
  const box = await guide.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(412);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
