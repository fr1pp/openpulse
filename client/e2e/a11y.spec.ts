import { expect, test } from "./fixtures.ts";

const PUBLIC_PAGES = [
  ["landing", "/", "See who needs you first."],
  ["clinician sign-in", "/login", "Sign in"],
  ["patient sign-in", "/portal/login", "See your readings"],
  ["not found", "/nowhere", "No signal on this page"],
] as const;

const CLINICIAN_PAGES = [
  ["ward", "/dashboard", "Ward"],
  ["patient", "/patients/4", "James O'Brien"],
  ["patient tables", "/patients/4?view=table", "James O'Brien"],
  ["records", "/patients", "Patients"],
  ["simulator", "/simulator", "Simulator"],
] as const;

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });

    for (const [name, path, heading] of PUBLIC_PAGES) {
      test(`${name} has no detectable accessibility violations`, async ({
        page,
        expectAccessible,
      }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        await expectAccessible();
      });
    }

    for (const [name, path, heading] of CLINICIAN_PAGES) {
      test(`${name} has no detectable accessibility violations`, async ({
        page,
        signIn,
        expectAccessible,
      }) => {
        await signIn("admin");
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        await expect(page.locator("[aria-hidden].animate-pulse")).toHaveCount(0);
        await expectAccessible();
      });
    }

    test("the patient portal has no detectable accessibility violations", async ({
      page,
      signIn,
      expectAccessible,
    }) => {
      await signIn("patient");
      await page.goto("/portal");
      await expect(page.getByRole("heading", { name: "Heartbeat" })).toBeVisible();
      await expect(page.locator("[aria-hidden].animate-pulse")).toHaveCount(0);
      await expectAccessible();
    });

    test("open dialogs have no detectable accessibility violations", async ({
      page,
      signIn,
      expectAccessible,
    }) => {
      await signIn("admin");
      await page.goto("/patients");
      await page.getByRole("button", { name: "Add patient" }).click();
      await expect(page.getByRole("dialog", { name: "Add a patient" })).toBeVisible();
      await page.getByRole("dialog").getByRole("button", { name: "Add patient" }).click();
      await expect(page.getByText("Enter a first name")).toBeVisible();
      await expectAccessible();
    });
  });
}
