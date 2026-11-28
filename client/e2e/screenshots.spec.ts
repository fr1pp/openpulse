import { expect, simulator, test } from "./fixtures.ts";

// Regenerates the README's screenshots. Not part of the test run: use `just screenshots`.
test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to capture");

const OUT = "../assets/screenshots";

const PAGES = [
  { name: "landing", path: "/", as: null, ready: "See who needs you first." },
  { name: "sign-in", path: "/login", as: null, ready: "Sign in" },
  { name: "patient-sign-in", path: "/portal/login", as: null, ready: "See your readings" },
  { name: "ward", path: "/dashboard", as: "admin", ready: "Ward" },
  { name: "patient", path: "/patients/4", as: "admin", ready: "James O'Brien" },
  {
    name: "patient-tables",
    path: "/patients/4?range=1d&view=table",
    as: "admin",
    ready: "James O'Brien",
  },
  { name: "records", path: "/patients", as: "admin", ready: "Patients" },
  { name: "simulator", path: "/simulator", as: "admin", ready: "Simulator" },
  { name: "portal", path: "/portal", as: "patient", ready: /Priya/ },
] as const;

for (const scheme of ["light", "dark"] as const) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });

    for (const view of PAGES) {
      test(`${view.name}`, async ({ page, signIn }, testInfo) => {
        if (view.as) await signIn(view.as);
        await page.goto(view.path);
        await expect(page.getByRole("heading", { level: 1, name: view.ready })).toBeVisible();
        await expect(page.locator("[aria-hidden].animate-pulse")).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: `${OUT}/${view.name}-${testInfo.project.name}-${scheme}.png`,
          fullPage: testInfo.project.name === "desktop",
        });
      });
    }
  });
}

test("ward with a critical patient", async ({ page, signIn }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop");
  await signIn("admin");
  await simulator(page, "speed", { speed: 60 });
  await simulator(page, "scenario", { patientId: 6, scenarioId: "desaturation" });
  await page.goto("/dashboard");
  const robert = page
    .getByRole("region", { name: "Patients" })
    .getByRole("listitem")
    .filter({ hasText: "Robert Chen" });
  await expect(robert).toHaveAttribute("data-status", "critical", { timeout: 40_000 });
  await page.screenshot({ path: `${OUT}/ward-critical-desktop-light.png`, fullPage: true });
  await simulator(page, "speed", { speed: 1 });
  await simulator(page, "reset");
});
