import { expect, test } from "./fixtures.ts";

test("on a phone the tab bar moves between pages and nothing scrolls sideways", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  await page.goto("/dashboard");
  await expect(page.getByRole("main").locator("li[data-status]")).toHaveCount(9);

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

test("everything on the ward is inside its card, at phone and laptop widths", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  for (const width of [390, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dashboard");
    const cards = page.getByRole("main").locator("li[data-status]");
    await expect(cards).toHaveCount(9);
    await expect(cards.locator("svg").first()).toBeVisible();
    const clipped = await cards.evaluateAll(
      (items) =>
        items.flatMap((item) => {
          const bounds = item.getBoundingClientRect();
          return [...item.querySelectorAll("p, svg, h3")].filter(
            (child) => child.getBoundingClientRect().right > bounds.right + 0.5,
          );
        }).length,
    );
    expect(clipped, `content cut off at ${width}px`).toBe(0);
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

test("on a phone the portal's table fits its card at every period", async ({ page, signIn }) => {
  await signIn("patient");
  for (const range of ["6h", "1d", "7d"]) {
    await page.goto(`/portal?range=${range}`);
    const table = page.getByRole("region", { name: "Readings table" }).getByRole("table");
    await expect(table.getByRole("row").nth(1)).toBeVisible();
    const report = await table.evaluate((element) => ({
      overflow: element.scrollWidth - element.parentElement!.clientWidth,
      heights: [...element.querySelectorAll("tbody tr")].map((row) => row.clientHeight),
    }));
    expect(report.overflow, `table runs past its card at ${range}`).toBeLessThanOrEqual(0);
    expect(Math.max(...report.heights), `a row wraps at ${range}`).toBeLessThan(44);
  }
});

test("on a phone the patient page stays where it is when the range or the vital changes", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  await page.goto("/patients/2");
  const week = page.getByRole("radio", { name: "Last 7 days" });
  await expect(week).toBeVisible();
  await page.evaluate(() =>
    document.querySelector("[data-slot=segmented-control]")?.scrollIntoView({ block: "center" }),
  );
  const at = await page.evaluate(() => scrollY);
  expect(at).toBeGreaterThan(0);

  await week.tap();
  await expect(page).toHaveURL(/range=7d/);
  expect(await page.evaluate(() => scrollY)).toBe(at);

  await page.getByRole("tab", { name: /^Temperature/ }).tap();
  await expect(page).toHaveURL(/measure=temperature/);
  expect(await page.evaluate(() => scrollY)).toBe(at);
});

test("on a phone a reading tapped on the chart stays until a press outside it", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  await page.goto("/patients/2");
  const readout = page.getByTestId("vital-readout");
  await expect(readout).toHaveText(/^Latest reading/);
  const control = page.locator("[data-slot=slider-control]").first();
  await control.scrollIntoViewIfNeeded();
  const box = (await control.boundingBox())!;

  await page.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height / 2);
  await expect(readout).toHaveText(/^Reading at/);
  // iOS Safari can move focus off the slider after the tap.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(readout).toHaveText(/^Reading at/);

  await page.getByRole("heading", { name: "All readings" }).tap();
  await expect(readout).toHaveText(/^Latest reading/);
});

test("on a phone a tapped vital tab stays down from the press to its selection", async ({
  page,
  signIn,
}) => {
  await signIn("admin");
  await page.goto("/patients/2");
  const cdp = await page.context().newCDPSession(page);
  const centre = async (name: RegExp) => {
    const box = (await page.getByRole("tab", { name }).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  // Each frame: how far the tab has sunk, whether it's held, and whether it's selected.
  const record = (label: string) =>
    page.evaluate((prefix) => {
      const tab = [...document.querySelectorAll("[data-slot=tabs-tab]")].find((each) =>
        each.textContent?.startsWith(prefix),
      )!;
      const frames: Array<{ sunk: number; held: boolean; selected: boolean }> = [];
      (window as unknown as { frames_: typeof frames }).frames_ = frames;
      const tick = () => {
        frames.push({
          sunk: Number.parseFloat(getComputedStyle(tab).translate) || 0,
          held: tab.hasAttribute("data-holding"),
          selected: tab.hasAttribute("data-selected"),
        });
        if (frames.length < 50) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, label);
  const frames = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            frames_: Array<{ sunk: number; held: boolean; selected: boolean }>;
          }
        ).frames_,
    );
  await expect(page.getByRole("tab", { name: /^Temperature/ })).toBeVisible();

  const point = await centre(/^Temperature/);
  await record("Temperature");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await page.waitForTimeout(150);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("tab", { name: /^Temperature/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.waitForTimeout(500);
  const tap = await frames();
  const pressed = tap.findIndex((frame) => frame.held);
  expect(pressed).toBeGreaterThanOrEqual(0);
  for (const [index, frame] of tap.slice(pressed).entries()) {
    expect(
      frame.held || frame.selected,
      `frame ${pressed + index} is neither held nor selected`,
    ).toBe(true);
    expect(frame.sunk).toBeGreaterThanOrEqual(tap[pressed + index - 1]?.sunk ?? 0);
  }

  const start = await centre(/^Oxygen/);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
  for (let step = 1; step <= 6; step += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x, y: start.y - step * 8 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(300);
  await expect(page.getByRole("tab", { name: /^Oxygen/ })).toHaveAttribute(
    "aria-selected",
    "false",
  );
});
