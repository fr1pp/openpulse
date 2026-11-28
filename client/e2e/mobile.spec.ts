import { expect, test } from "./fixtures.ts";

test("on a phone the tab bar moves between pages and nothing scrolls sideways", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  await page.goto("/dashboard");
  await expect(page.getByRole("region", { name: "Patients" }).getByRole("listitem")).toHaveCount(9);

  const tabs = page.getByRole("navigation", { name: "Main" }).last();
  await tabs.getByRole("link", { name: "Patients" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Patients" })).toBeVisible();
  await tabs.getByRole("link", { name: "Simulator" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Simulator" })).toBeVisible();

  for (const path of ["/dashboard", "/patients/4", "/patients", "/simulator"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});

test("every vital on the ward is inside its card, at phone and laptop widths", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  for (const width of [390, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dashboard");
    const card = page.getByRole("region", { name: "Patients" });
    await expect(card.getByRole("listitem")).toHaveCount(9);
    const clipped = await card.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return [...element.querySelectorAll("li p")].filter(
        (cell) => cell.getBoundingClientRect().right > bounds.right + 0.5,
      ).length;
    });
    expect(clipped, `vitals cut off at ${width}px`).toBe(0);
  }
});

test("on a phone a dialog opens as a sheet and still submits", async ({ page, signIn }) => {
  await signIn("admin");
  await page.goto("/patients/1");
  await page.getByRole("button", { name: "Edit details" }).tap();
  const sheet = page.getByRole("dialog", { name: "Edit Priya Sharma" });
  await expect(sheet).toHaveAttribute("data-presentation", "sheet");
  await sheet.getByRole("button", { name: "Save changes" }).tap();
  await expect(sheet).toHaveCount(0);
});
