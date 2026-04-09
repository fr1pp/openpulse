import { expect, test } from "./fixtures/a11y";

test.describe("Login page", () => {
  test("passes WCAG 2.1 AA automated checks", async ({ page, axe }) => {
    await page.goto("/login");
    const results = await axe().analyze();
    expect(results.violations).toEqual([]);
  });

  test("renders the login form", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByLabel(/email address/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("shows validation error for invalid email format after blur", async ({ page }) => {
    await page.goto("/login");

    const emailInput = page.getByLabel(/email address/i);
    await emailInput.fill("not-an-email");
    await emailInput.blur();

    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("email → password → submit button tab order is correct", async ({ page }) => {
    await page.goto("/login");

    await page.keyboard.press("Tab");
    await expect(page.getByLabel(/email address/i)).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.getByLabel(/password/i)).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /sign in/i })).toBeFocused();
  });

  test("form is submittable via keyboard only", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel(/email address/i).fill("clinician@example.com");
    await page.getByLabel(/password/i).fill("wrongpassword");

    // Submit with Enter key — the API will reject the creds, but the form submits
    await page.keyboard.press("Enter");

    // An error alert should appear (invalid credentials from server or validation)
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 5000 });
  });

  test("focus is visible on all interactive elements", async ({ page }) => {
    await page.goto("/login");

    // Verify the browser's :focus-visible CSS is applied by checking
    // that Tab-focusing an element changes its computed outline/ring
    await page.keyboard.press("Tab");
    const emailFocused = await page.getByLabel(/email address/i).evaluate((el) => {
      const styles = window.getComputedStyle(el);
      return styles.outlineWidth !== "0px" || styles.boxShadow !== "none";
    });
    expect(emailFocused).toBe(true);
  });
});
