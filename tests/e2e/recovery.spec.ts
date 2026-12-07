import { test, expect } from "@playwright/test";

test("custom mobility flow preserves its paused timer across refresh and saves actual steps", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/mobility");
  await page
    .getByRole("button", { name: "Create routine", exact: true })
    .click();
  const create = page.getByRole("dialog");
  await create.getByLabel("Routine name").fill("My wrist reset");
  await create
    .getByLabel("Movement 1", { exact: true })
    .selectOption("wrist-rotation");
  await create.getByLabel("Seconds", { exact: true }).fill("15");
  await create.getByLabel("Reps (0 = timed)").fill("5");
  await create
    .getByRole("button", { name: "Save routine", exact: true })
    .click();
  await expect(create).not.toBeVisible();
  const flow = page.locator(".card").filter({
    has: page.getByRole("heading", { name: "My wrist reset", exact: true }),
  });
  await flow.getByRole("button", { name: "Start flow", exact: true }).click();
  let guide = page.getByTestId("guided-routine");
  await guide
    .getByRole("button", { name: "Start step timer", exact: true })
    .click();
  await page.clock.fastForward("00:05");
  await guide
    .getByRole("button", { name: "Pause step timer", exact: true })
    .click();
  await expect(guide.getByText("00:10", { exact: true })).toBeVisible();
  await page.reload();
  await page
    .locator(".card")
    .filter({
      has: page.getByRole("heading", { name: "My wrist reset", exact: true }),
    })
    .getByRole("button", { name: "Start flow", exact: true })
    .click();
  guide = page.getByTestId("guided-routine");
  await expect(guide.getByText("00:10", { exact: true })).toBeVisible();
  await page.clock.fastForward("00:10");
  await expect(guide.getByText("00:10", { exact: true })).toBeVisible();
  await guide
    .getByRole("button", { name: "Add repetition", exact: true })
    .click();
  await guide
    .getByRole("checkbox", { name: "Mark step complete", exact: true })
    .check();
  await guide
    .getByRole("button", { name: "Start step timer", exact: true })
    .click();
  await page.clock.fastForward("00:10");
  await expect(
    guide.getByText("Interval complete", { exact: true }),
  ).toBeVisible();
  await guide
    .getByRole("button", { name: "Finish routine", exact: true })
    .click();
  await expect(
    guide.getByRole("button", { name: "Session saved", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(page.getByText("1 steps", { exact: true })).toBeVisible();
});

test("skipped mobility steps remain incomplete in saved history", async ({
  page,
}) => {
  await page.goto("/mobility");
  await page
    .locator(".card")
    .filter({
      has: page.getByRole("heading", { name: "Shoulder reset", exact: true }),
    })
    .getByRole("button", { name: "Start flow", exact: true })
    .click();
  const guide = page.getByTestId("guided-routine");
  await guide.getByRole("button", { name: "Skip step", exact: true }).click();
  await guide
    .getByRole("checkbox", { name: "Mark step complete", exact: true })
    .check();
  await guide
    .getByRole("button", { name: "Save completed steps", exact: true })
    .click();
  await expect(
    page.getByText("Shoulder reset saved · 1 of 4 steps completed.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(page.getByText("1 steps", { exact: true })).toBeVisible();
});

test("pelvic relaxation-only timer survives refresh and excludes paused time", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/pelvic-floor");
  await page.getByLabel("Session mode", { exact: true }).selectOption("relax");
  await page.getByLabel("Breathing (seconds)", { exact: true }).fill("30");
  await page.getByLabel("Final rest (seconds)", { exact: true }).fill("30");
  await page
    .getByRole("button", { name: "Start session", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Breathe", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Contractions", { exact: true })).toHaveCount(0);
  await page.clock.fastForward("00:10");
  await page
    .getByRole("button", { name: "Pause pelvic floor timer", exact: true })
    .click();
  await expect(page.getByText("00:20", { exact: true })).toBeVisible();
  await page.clock.fastForward("00:10");
  await expect(page.getByText("00:20", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Resume pelvic floor timer",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText("00:20", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Resume pelvic floor timer", exact: true })
    .click();
  await page.clock.fastForward("00:20");
  await expect(
    page.getByRole("heading", { name: "Rest", exact: true }),
  ).toBeVisible();
  await page.clock.fastForward("00:30");
  await expect(
    page.getByRole("heading", { name: "Complete", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save session", exact: true }).click();
  await expect(
    page.getByText("Breathing & relaxation", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("01:00", { exact: true })).toBeVisible();
});

test("pelvic floor mode provides gentle contractions and complete relaxation", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/pelvic-floor");
  await page.getByLabel("Breathing (seconds)", { exact: true }).fill("30");
  await page.getByLabel("Contractions", { exact: true }).fill("1");
  await page.getByLabel("Hold (3–5 seconds)", { exact: true }).fill("3");
  await page.getByLabel("Relax (5–10 seconds)", { exact: true }).fill("5");
  await page
    .getByRole("button", { name: "Start session", exact: true })
    .click();
  await page.clock.fastForward("00:30");
  await expect(
    page.getByRole("heading", { name: "Contract", exact: true }),
  ).toBeVisible();
  await page.clock.fastForward("00:01");
  await expect(
    page.getByRole("heading", { name: "Hold", exact: true }),
  ).toBeVisible();
  await page.clock.fastForward("00:03");
  await expect(
    page.getByRole("heading", { name: "Relax", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 / 1 contractions", { exact: true }),
  ).toBeVisible();
});
