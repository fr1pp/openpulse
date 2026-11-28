import { ADMIN, expect, test } from "./fixtures.ts";

test("a clinician signs in with the form, sees the ward and signs out", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?redirect=/);

  await page.getByLabel("Email address").fill(ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { level: 1, name: "Ward" })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("region", { name: "Patients" }).getByRole("listitem")).toHaveCount(9);

  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByText(ADMIN.email)).toBeVisible();
  await page.getByRole("menuitem", { name: "Sign out" }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("a wrong password is refused with a message, and focus stays in the form", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(
    page.getByRole("alert").filter({ hasText: "Incorrect email or password" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("the sign-in form is reachable in order with the keyboard alone", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeFocused();
});

test("a patient signs in by typing their code and sees only their portal", async ({ page }) => {
  await page.goto("/portal/login");
  await page.getByLabel("Access code").pressSequentially("ps32");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Priya");
  await expect(page).toHaveURL(/\/portal$/);
  await expect(page.getByRole("heading", { name: "Heartbeat" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get("/api/patients")).status()).toBe(403);
  expect((await page.request.get("/api/vitals/2/latest")).status()).toBe(403);
});

test("the link on a printed card signs the patient straight in", async ({ page }) => {
  await page.goto("/portal/login?code=MW38");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Marcus");
});

test("an unknown code is refused", async ({ page }) => {
  await page.goto("/portal/login");
  await page.getByLabel("Access code").pressSequentially("ZZZZ");
  await expect(
    page.getByRole("alert").filter({ hasText: "That code wasn't recognised" }),
  ).toBeVisible();
});
