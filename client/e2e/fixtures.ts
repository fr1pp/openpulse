import AxeBuilder from "@axe-core/playwright";
import { test as base, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const ADMIN = { email: "admin@openpulse.dev", password: "password123" };
export const MEMBER = { email: "nurse@openpulse.dev", password: "password123" };
export const PATIENT_CODE = "PS32";

interface Fixtures {
  /** Signs in through the API, so a test starts on the page it is about. */
  signIn: (who: "admin" | "member" | "patient") => Promise<void>;
  /** Fails the test on any WCAG 2.1 A or AA violation axe can detect on the current page. */
  expectAccessible: () => Promise<void>;
}

export const test = base.extend<Fixtures>({
  signIn: async ({ page }, use) => {
    await use(async (who) => {
      const response =
        who === "patient"
          ? await page.request.post("/api/auth/patient-login", { data: { code: PATIENT_CODE } })
          : await page.request.post("/api/auth/login", { data: who === "admin" ? ADMIN : MEMBER });
      expect(response.ok()).toBe(true);
    });
  },
  expectAccessible: async ({ page }, use) => {
    await use(async () => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map((violation) => ({
          rule: violation.id,
          help: violation.help,
          nodes: violation.nodes.map((node) => `${node.target.join(" ")} — ${node.failureSummary}`),
        })),
      ).toEqual([]);
    });
  },
});

export { expect };

export async function simulator(page: Page, action: string, data: object = {}) {
  const response = await page.request.post(`/api/simulator/${action}`, { data });
  expect(response.ok()).toBe(true);
}
