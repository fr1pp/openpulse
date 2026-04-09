import AxeBuilder from "@axe-core/playwright";
import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

/**
 * Extends Playwright's test with an `axe` fixture that pre-configures
 * @axe-core/playwright for WCAG 2.1 Level AA scanning.
 */
export const test = base.extend<{ axe: () => AxeBuilder }>({
  axe: async ({ page }, use) => {
    await use(() =>
      new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    );
  },
});
