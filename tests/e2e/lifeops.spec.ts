import { expect, test } from "@playwright/test";

test("first-run template, one-tap capture, and persistence", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Choose how to begin" }),
  ).toBeVisible();

  await page.getByRole("button", { name: /Balanced basics/ }).click();
  await expect(
    page.getByRole("heading", { name: "Your life, in signal." }),
  ).toBeVisible();
  await expect(page.getByText("Movement", { exact: true }).first()).toBeVisible();

  await page
    .getByRole("button", { name: /Movement No signal yet/ })
    .click();
  await expect(page.getByText("Movement logged")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Movement Captured today/ }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", { name: /Movement Captured today/ }),
  ).toBeVisible();
});

test("weekly review can be saved and exported", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explore with demo data/ }).click();
  await page.goto("/review");

  await expect(
    page.getByRole("heading", { name: "Your week, honestly." }),
  ).toBeVisible();
  await page
    .getByLabel("What made this week easier or harder?")
    .fill("Morning blocks were easier.");
  await page
    .getByLabel("What is one intention for next week?")
    .fill("Start before email.");
  await page.getByRole("button", { name: "Save weekly review" }).click();
  await expect(page.getByText("Weekly review saved")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Markdown" }).click();
  expect((await download).suggestedFilename()).toContain("lifeops-review");
});

test("share preview is explicit and snapshot renders read-only", async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name === "mobile-chromium");
  await page.goto("/");
  await page.getByRole("button", { name: /Explore with demo data/ }).click();
  await page.getByRole("link", { name: /Whole life pulse/ }).first().click();
  await page.getByRole("button", { name: "Share" }).click();

  await expect(
    page.getByRole("heading", { name: "Exactly what leaves this device" }),
  ).toBeVisible();
  const link = await page.getByLabel("Reviewed snapshot link").inputValue();
  expect(link).toContain("/share#snapshot=");
  expect(await page.getByText("Trackers", { exact: true }).count()).toBeGreaterThan(
    0,
  );

  const preview = await context.newPage();
  await preview.goto(link);
  await expect(preview.getByText("Read-only · notes removed · not live")).toBeVisible();
  await expect(preview.getByRole("heading", { level: 1 })).toContainText(
    "Whole life pulse",
  );
});

test("entry deletion is undoable and command palette is scoped", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explore with demo data/ }).click();
  await page.goto("/trackers/strength");
  const deleteButtons = page.getByRole("button", {
    name: /Delete entry from/,
  });
  const before = await deleteButtons.count();
  await deleteButtons.first().click();
  await expect(page.getByText("Entry moved to trash")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(deleteButtons).toHaveCount(before);

  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+K" : "Control+K",
  );
  await expect(
    page.getByRole("heading", { name: "Command palette" }),
  ).toBeVisible();
  await page.getByLabel("Search commands").fill("weekly review");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/review$/);
});

test("legacy v1 data migrates without being overwritten", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "lifeops.app-state.v1",
      JSON.stringify({
        version: 1,
        profile: { id: "local-user", displayName: "Alex" },
        trackers: [],
        entries: [],
        dashboards: [],
        preferences: { homeRange: "30d", weekStartsOn: 1 },
      }),
    );
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your life, in signal." }),
  ).toBeVisible();
  const storage = await page.evaluate(() => ({
    metadata: localStorage.getItem("lifeops.workspace.v2"),
    backup: localStorage.getItem("lifeops.backup.pre-v2"),
  }));
  expect(storage.metadata).toContain('"version":2');
  expect(storage.backup).toContain('"version":1');
});
