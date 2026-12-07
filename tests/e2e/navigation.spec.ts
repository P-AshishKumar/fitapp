import { test, expect } from "@playwright/test";
import { startPush } from "./helpers";

const fixedPages = [
  { path: "/", title: "A little stronger. Every day." },
  { path: "/workout", title: "Your next stronger." },
  { path: "/workout/active", title: "Ready when you are" },
  { path: "/routines", title: "Your routines" },
  { path: "/exercises", title: "Find your next good move." },
  { path: "/history", title: "Your training story." },
  { path: "/progress", title: "Progress you can feel." },
  { path: "/mobility", title: "A little room to move." },
  { path: "/recovery", title: "Make the easy days count." },
  { path: "/pelvic-floor", title: "A gentler kind of training." },
  { path: "/calendar", title: "Make space to move." },
  { path: "/profile", title: "Make it yours." },
  { path: "/settings", title: "Train your way." },
] as const;

test("all fixed application routes load with empty personal history and no runtime exceptions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of fixedPages) {
    const response = await page.goto(route.path);
    expect(response?.status(), `${route.path} response`).toBeLessThan(400);
    await expect(
      page.getByRole("heading", { name: route.title, exact: true, level: 1 }),
    ).toBeVisible();
  }
  await page.goto("/history");
  await expect(
    page.getByRole("heading", {
      name: "An unwritten training story",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/progress");
  await expect(
    page.getByRole("heading", {
      name: "The first data point is the beginning",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Your story starts with one session",
      exact: true,
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("searches and filters real exercises and clearly labels the unavailable animation", async ({
  page,
}) => {
  await page.goto("/exercises");
  await expect(
    page.getByRole("heading", {
      name: "Find your next good move.",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search exercises", exact: true })
    .fill("bench press");
  const bench = page.getByRole("link", {
    name: "View Barbell bench press",
    exact: true,
  });
  await expect(bench).toBeVisible();
  await page
    .getByRole("combobox", { name: "Filter by equipment", exact: true })
    .selectOption("Dumbbells");
  await expect(
    page.getByRole("heading", { name: "No matching movements", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "Search exercises", exact: true })
    .fill("bench press");
  await bench.click();
  await expect(page).toHaveURL(/\/exercises\/bench-press$/);
  await expect(
    page.getByRole("heading", {
      name: "Barbell bench press",
      exact: true,
      level: 1,
    }),
  ).toBeVisible();
  const fallback = page.getByTestId("animation-fallback");
  await expect(fallback).toBeVisible();
  await expect(
    fallback.getByText("Demonstration not yet licensed", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Set yourself up well", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Use rack safety arms or a capable spotter", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Previous performance", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Your first set is still ahead",
      exact: true,
    }),
  ).toBeVisible();
});

test("calendar navigation and weekly schedule editing persist without creating workout history", async ({
  page,
}) => {
  await page.goto("/calendar");
  await expect(
    page.getByRole("heading", { name: "Make space to move.", exact: true }),
  ).toBeVisible();
  const monthHeading = page.locator(".calendar-toolbar h2");
  const original = await monthHeading.innerText();
  await page.getByRole("button", { name: "Next month", exact: true }).click();
  await expect(monthHeading).not.toHaveText(original);
  await page
    .getByRole("button", { name: "Previous month", exact: true })
    .click();
  await expect(monthHeading).toHaveText(original);
  await page
    .getByRole("button", { name: "Edit weekly schedule", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Your weekly rhythm",
    exact: true,
  });
  await dialog
    .getByRole("combobox", { name: "Monday workout", exact: true })
    .selectOption("pull");
  await expect(
    dialog.getByRole("combobox", { name: "Monday workout", exact: true }),
  ).toHaveValue("pull");
  await dialog.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Edit weekly schedule", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Monday workout", exact: true }),
  ).toHaveValue("pull");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.goto("/history");
  await expect(
    page.getByRole("heading", {
      name: "An unwritten training story",
      exact: true,
    }),
  ).toBeVisible();
});

test.describe("390px mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("fixed five-tab navigation remains usable and screens stay within the viewport", async ({
    page,
  }) => {
    for (const route of fixedPages) {
      await page.goto(route.path);
      await expect(
        page.getByRole("heading", { name: route.title, exact: true, level: 1 }),
      ).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      expect(
        dimensions.documentWidth,
        `${route.path} document width`,
      ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
    }
    const navigation = page.getByRole("navigation", {
      name: "Mobile navigation",
      exact: true,
    });
    await expect(navigation).toBeVisible();
    await expect(navigation.getByRole("link")).toHaveCount(5);
    await navigation
      .getByRole("link", { name: "Exercises", exact: true })
      .click();
    await expect(page).toHaveURL(/\/exercises$/);
    await navigation
      .getByRole("link", { name: "Progress", exact: true })
      .click();
    await expect(page).toHaveURL(/\/progress$/);
    await navigation
      .getByRole("link", { name: "Profile", exact: true })
      .click();
    await expect(page).toHaveURL(/\/profile$/);
    await navigation
      .getByRole("link", { name: "Workout", exact: true })
      .click();
    await expect(page).toHaveURL(/\/workout$/);
    await navigation.getByRole("link", { name: "Home", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("active workout keeps its table scroll local and supports touch-sized set controls", async ({
    page,
  }) => {
    await startPush(page);
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    expect(dimensions.documentWidth).toBeLessThanOrEqual(
      dimensions.viewportWidth + 1,
    );
    const table = page.locator(".set-table-wrap");
    await expect(table).toBeVisible();
    const tableDimensions = await table.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
      overflow: getComputedStyle(element).overflowX,
    }));
    expect(tableDimensions.scroll).toBeGreaterThan(tableDimensions.client);
    expect(tableDimensions.overflow).toMatch(/auto|scroll/);
    const weight = page.getByRole("spinbutton", {
      name: "Set 1 weight kg",
      exact: true,
    });
    const box = await weight.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByTestId("animation-fallback")).toBeVisible();
    await weight.fill("40");
    await page
      .getByRole("spinbutton", { name: "Set 1 repetitions", exact: true })
      .fill("6");
    await page
      .getByRole("button", { name: "Complete set 1", exact: true })
      .click();
    await expect(page.getByTestId("rest-timer")).toBeVisible();
    const restBox = await page.getByTestId("rest-timer").boundingBox();
    const navBox = await page
      .getByRole("navigation", { name: "Mobile navigation", exact: true })
      .boundingBox();
    expect(restBox!.y + restBox!.height).toBeLessThanOrEqual(navBox!.y);
    const after = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    expect(after.documentWidth).toBeLessThanOrEqual(after.viewportWidth + 1);
  });
});
