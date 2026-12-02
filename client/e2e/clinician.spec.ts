import { expect, simulator, test } from "./fixtures.ts";

test.describe("ward and patient pages", () => {
  test.beforeEach(async ({ signIn }) => signIn("admin"));

  test("the ward sorts patients into tiers and searches by name or condition", async ({ page }) => {
    await page.goto("/dashboard");
    const rows = page.getByRole("main").locator("li[data-status]");
    await expect(rows).toHaveCount(9);
    await expect(page.getByRole("region", { name: "Stable" })).toBeVisible();

    await page.getByRole("searchbox", { name: "Search patients" }).fill("sickle");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Aisha Okafor");
    await expect(page).toHaveURL(/q=sickle/);

    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(rows).toHaveCount(9);
  });

  test("a patient's chart follows the vital and the time range, above a table of the same readings", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "James O'Brien" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "James O'Brien" })).toBeVisible();

    await expect(page.locator("output[data-status]")).toContainText(
      /in range|has (been|just turned)/,
    );
    const chart = page.getByRole("tabpanel", { name: /^Heart rate/ });
    await expect(chart.locator("svg path[stroke]").first()).toBeVisible();

    await page.getByRole("radio", { name: "Last 7 days" }).click();
    await expect(page).toHaveURL(/range=7d/);
    await expect(chart.locator("svg path[stroke]").first()).toBeVisible();

    await page.getByRole("tab", { name: /^Blood pressure/ }).click();
    await expect(page).toHaveURL(/measure=bloodPressure/);
    const pressure = page.getByRole("tabpanel", { name: /^Blood pressure/ });
    await expect(pressure.getByText("Systolic", { exact: true })).toBeVisible();
    await expect(pressure.getByRole("slider")).toHaveCount(2);

    const table = page.getByRole("region", { name: "Readings table" });
    await expect(table.getByRole("row")).not.toHaveCount(0);
    // The table's own header is for screen readers; the names on screen sit above the scroll.
    await expect(table.getByRole("columnheader", { name: "HR bpm" })).toHaveCount(1);
  });

  // A reading from the past carries its clock time; the latest one says how long ago it was.
  const CLOCK_TIME = /\d{1,2}:\d{2}/;

  test("arrow keys on a chart read out each reading, and every tab follows", async ({ page }) => {
    await page.goto("/patients/1");
    const readout = page.getByTestId("vital-readout");
    await expect(readout).toContainText("Latest reading");
    await expect(page.getByRole("tab", { name: /^Heart rate/ })).toContainText("bpm");

    const scrubber = page.getByRole("slider", { name: /^Heart rate reading/ });
    await scrubber.focus();
    for (let step = 0; step < 30; step++) await page.keyboard.press("ArrowLeft");

    await expect(readout).toContainText(/^Reading at .*\d{1,2}:\d{2}/);
    await expect(scrubber).toHaveAttribute("aria-valuetext", /bpm, (normal|concerning|critical)$/);
    // Each tab shows what it read at that moment, taken from the same row of the table.
    const heartRate = (await scrubber.getAttribute("aria-valuetext"))!.match(/: (\d+) bpm/)![1]!;
    await expect(page.getByRole("tab", { name: /^Heart rate/ })).toContainText(`${heartRate}bpm`);

    await page.keyboard.press("Tab");
    await expect(readout).toContainText("Latest reading");
  });

  test("hovering a chart shows the reading under the pointer", async ({ page }) => {
    await page.goto("/patients/1");
    await page.getByRole("tab", { name: /^Oxygen saturation/ }).click();
    const panel = page.getByRole("tabpanel", { name: /^Oxygen saturation/ });
    const readout = panel.getByTestId("vital-readout");
    await expect(readout).toContainText("Latest reading");
    await panel.locator('[data-slot="slider-control"]').hover({ position: { x: 200, y: 60 } });
    await expect(readout).toContainText(CLOCK_TIME);
  });

  test("an admin adds a patient, gets their access card, edits and removes them", async ({
    page,
  }) => {
    await page.goto("/patients");
    await page.getByRole("button", { name: "Add patient" }).click();
    const form = page.getByRole("dialog", { name: "Add a patient" });
    await form.getByLabel("First name").fill("Ada");
    await form.getByLabel("Last name").fill("Byron");
    await form
      .getByRole("group", { name: "Date of birth" })
      .getByRole("spinbutton", { name: /month/i })
      .click();
    await page.keyboard.type("05041990");
    await form.getByRole("combobox", { name: "Gender" }).click();
    await page.getByRole("option", { name: "Female" }).click();
    await form.getByRole("button", { name: "Add patient" }).click();

    const card = page.getByRole("dialog", { name: "Access card for Ada Byron" });
    await expect(card.getByText(/^[A-Z2-9]{4}$/)).toBeVisible();
    await card.getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("link", { name: "Ada Byron" })).toBeVisible();

    await page.getByRole("button", { name: "Edit Ada Byron" }).click();
    const edit = page.getByRole("dialog", { name: "Edit Ada Byron" });
    await edit.getByLabel("Last name").fill("Lovelace");
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("link", { name: "Ada Lovelace" })).toBeVisible();

    await page.getByRole("button", { name: "Remove Ada Lovelace" }).click();
    await page
      .getByRole("alertdialog", { name: "Remove Ada Lovelace?" })
      .getByRole("button", { name: "Remove patient" })
      .click();
    await expect(page.getByRole("link", { name: "Ada Lovelace" })).toHaveCount(0);
  });

  test("replacing an access code makes the old one stop working", async ({ page }) => {
    await page.goto("/patients/9");
    await page.getByRole("button", { name: "Access card" }).click();
    const card = page.getByRole("dialog", { name: /^Access card for/ });
    await expect(card.getByText("LT18")).toBeVisible();

    await card.getByRole("button", { name: "New code" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Replace code" }).click();
    await expect(card.getByText("LT18")).toHaveCount(0);

    const old = await page.request.post("/api/auth/patient-login", { data: { code: "LT18" } });
    expect(old.status()).toBe(401);
  });
});

test("a clinician who isn't an admin can edit but not add or remove", async ({ page, signIn }) => {
  await signIn("member");
  await page.goto("/patients");
  await expect(page.getByRole("button", { name: "Edit Priya Sharma" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add patient" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);
  expect((await page.request.delete("/api/patients/1")).status()).toBe(403);
});

test.describe("simulator", () => {
  test.beforeEach(async ({ signIn }) => signIn("admin"));
  test.afterEach(async ({ page }) => {
    await simulator(page, "speed", { speed: 1 });
    await simulator(page, "reset");
    await simulator(page, "resume");
  });

  test("a scenario at high speed turns a patient critical, live, on the ward", async ({ page }) => {
    await page.goto("/simulator");
    const speed = page.getByRole("slider", { name: "Speed" });
    await speed.focus();
    await page.keyboard.press("End");
    await expect(page.getByText("A new reading every 2 s")).toBeVisible();

    await page.getByRole("button", { name: "Scenario for Robert Chen" }).click();
    await page.getByRole("menuitem", { name: /Desaturation/ }).click();
    await expect(page.getByText(/Desaturation · \d+ min left/)).toBeVisible();

    await page.getByRole("link", { name: "Ward" }).click();
    const robert = page
      .getByRole("region", { name: "Needs you now" })
      .getByRole("listitem")
      .filter({ hasText: "Robert Chen" });
    await expect(robert).toBeVisible({ timeout: 40_000 });
    await expect(robert).toHaveAttribute("data-status", "critical");
    await expect(robert.getByText("Oxygen saturation", { exact: true })).toBeVisible();
    await expect(robert.getByText(/^Critical (just now|for \d+ s)/)).toBeVisible();
    await expect(robert.locator("svg path[stroke]")).toBeVisible();
    await expect(page.getByText(/need(s)? you now/)).toBeVisible();
  });

  test("pausing stops new readings and the switch shows it", async ({ page }) => {
    await page.goto("/simulator");
    const running = page.getByRole("switch", { name: "Simulation running" });
    await expect(running).toBeChecked();
    await running.click();
    await expect(running).not.toBeChecked();
    expect((await (await page.request.get("/api/simulator")).json()).running).toBe(false);
  });
});

test("moving over a chart doesn't move the page under the pointer", async ({ page, signIn }) => {
  await signIn("admin");
  for (const width of [540, 1100, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/patients/2");
    const control = page.locator("[data-slot=slider-control]").first();
    await control.scrollIntoViewIfNeeded();
    const box = (await control.boundingBox())!;
    const tops = new Set<number>();
    for (let step = 0; step <= 20; step += 1) {
      await page.mouse.move(box.x + (box.width * step) / 20, box.y + 4);
      tops.add(Math.round((await control.boundingBox())!.y));
    }
    expect([...tops], `the chart moved at ${width}px`).toHaveLength(1);
  }
});
