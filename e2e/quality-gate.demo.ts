import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { artwork } from "./artwork.ts";
import { serve } from "./demo.ts";

const views = [
  { name: "lookups", path: "/?lang=en&help=off", ready: 'main[data-ready="true"]' },
  { name: "builder", path: "/builder.html?lang=en", ready: '#bld-stage kuni-card[data-ready="true"]' },
  { name: "embed", path: "/embed/?code=JP&lang=en&theme=light", ready: 'kuni-card[data-ready="true"]' },
  { name: "docs", path: "/docs/index.html", ready: "main h1" },
];

test.use({ colorScheme: "light" });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (route) => route.abort());
  await serve(page, baseURL);
  await artwork(page);
});

for (const { name, path, ready } of views) {
  test(`${name} has no untracked WCAG 2.2 AA axe findings`, async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== "chromium", "Scan both responsive layouts in Chromium");
    await page.goto(path);
    await expect(page.locator(ready)).toBeVisible({ timeout: 20_000 });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    await testInfo.attach("axe-findings", { body: JSON.stringify(results.violations), contentType: "application/json" });

    const unexpected = results.violations.flatMap(({ id, nodes }) => nodes.filter((node) => {
      // KAZOKU-UI-180 tracks this exact contrast pair in the shared light palette.
      return id !== "color-contrast" || !node.any.some((check) => check.id === "color-contrast"
        && check.data?.fgColor === "#6b6f68" && check.data?.bgColor === "#f4efe4");
    }).map(({ target, failureSummary }) => ({ id, target, failureSummary })));
    expect(unexpected).toEqual([]);
  });

  test(`${name} matches the screenshot`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-desk" || process.platform !== "linux" || process.arch !== "x64", "Baselines use the Linux x64 Playwright CI image and its fonts");
    await page.goto(path);
    await expect(page.locator(ready)).toBeVisible({ timeout: 20_000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expect(page).toHaveScreenshot(`${name}.png`, { animations: "disabled", caret: "hide" });
  });
}
