import { expect, test } from "./fixtures/a11y";

test.describe("Patient login page", () => {
  test("passes WCAG 2.1 AA automated checks", async ({ page, axe }) => {
    await page.goto("/patient-login");
    const results = await axe().analyze();
    expect(results.violations).toEqual([]);
  });

  test("renders 4 character inputs and the Log In button", async ({ page }) => {
    await page.goto("/patient-login");

    for (let i = 1; i <= 4; i++) {
      await expect(page.getByLabel(`Character ${i} of 4`)).toBeVisible();
    }

    await expect(page.getByRole("button", { name: /log in/i })).toBeVisible();
  });

  test("Log In button is disabled when no code has been entered", async ({ page }) => {
    await page.goto("/patient-login");
    await expect(page.getByRole("button", { name: /log in/i })).toBeDisabled();
  });

  test("Log In button enables after entering 4 valid characters", async ({ page }) => {
    await page.goto("/patient-login");

    for (let i = 1; i <= 4; i++) {
      await page.getByLabel(`Character ${i} of 4`).fill(String.fromCharCode(64 + i));
    }

    await expect(page.getByRole("button", { name: /log in/i })).toBeEnabled();
  });

  test("non-alphanumeric input is rejected and slot stays empty", async ({ page }) => {
    await page.goto("/patient-login");

    const firstInput = page.getByLabel("Character 1 of 4");
    await firstInput.click();
    await page.keyboard.type("$");

    await expect(firstInput).toHaveValue("");
  });

  test("Log In button stays disabled with fewer than 4 characters", async ({ page }) => {
    await page.goto("/patient-login");

    await page.getByLabel("Character 1 of 4").fill("A");
    await page.getByLabel("Character 2 of 4").fill("B");

    await expect(page.getByRole("button", { name: /log in/i })).toBeDisabled();
  });

  test("ArrowRight moves focus to the next slot", async ({ page }) => {
    await page.goto("/patient-login");

    await page.getByLabel("Character 1 of 4").click();
    await page.keyboard.press("ArrowRight");

    await expect(page.getByLabel("Character 2 of 4")).toBeFocused();
  });

  test("ArrowLeft moves focus to the previous slot", async ({ page }) => {
    await page.goto("/patient-login");

    await page.getByLabel("Character 2 of 4").click();
    await page.keyboard.press("ArrowLeft");

    await expect(page.getByLabel("Character 1 of 4")).toBeFocused();
  });

  test("Backspace on empty slot focuses the previous slot", async ({ page }) => {
    await page.goto("/patient-login");

    // Focus slot 2 (which is empty) and backspace
    await page.getByLabel("Character 2 of 4").click();
    await page.keyboard.press("Backspace");

    await expect(page.getByLabel("Character 1 of 4")).toBeFocused();
  });

  test("pasting a 4-char code fills all slots", async ({ page }) => {
    await page.goto("/patient-login");

    await page.getByLabel("Character 1 of 4").click();
    await page.keyboard.insertText("ABCD");

    // Pasting triggers onChange — button should be enabled
    await expect(page.getByRole("button", { name: /log in/i })).toBeEnabled();
  });

  test("submitting an invalid code shows an error alert", async ({ page }) => {
    await page.goto("/patient-login");

    for (let i = 1; i <= 4; i++) {
      await page.getByLabel(`Character ${i} of 4`).fill("Z");
    }

    await page.getByRole("button", { name: /log in/i }).click();

    await expect(page.getByRole("alert")).toBeVisible({ timeout: 5000 });
  });

  test("code input group is correctly labelled for assistive technologies", async ({ page }) => {
    await page.goto("/patient-login");

    const group = page.getByRole("group", { name: /access code/i });
    await expect(group).toBeVisible();
  });
});
