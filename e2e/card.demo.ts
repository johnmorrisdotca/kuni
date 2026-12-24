// <kuni-card> from the built package: what it takes out of a host's SVG, and its refusals in the page's language.
import { expect, type Page, test } from "@playwright/test";

import { serve } from "./demo.ts";

async function card(page: Page, attributes: string) {
  await serve(page);
  await page.route("http://kuni.test/card-test.html", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Card</title></head>
<body><main><h1>Card</h1><kuni-card ${attributes}></kuni-card></main></body></html>` }));
  await page.goto("http://kuni.test/card-test.html");
}

test("a link out of a host's SVG is removed, whatever prefix it is written with", async ({ page }) => {
  await card(page, 'code="JP" fields="flag"');
  await page.evaluate(async () => {
    const host = document.querySelector("kuni-card") as HTMLElement & { options: unknown };
    host.options = { flag: async () => '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://www.w3.org/1999/xlink" viewBox="0 0 2 2"><a x:href="https://example.com/"><a href="https://example.org/"><rect width="2" height="2"/></a></a></svg>' };
    const url = "/dist/element-define.js";
    await import(url);
  });
  const drawn = page.locator("kuni-card svg");
  await expect(drawn).toBeVisible();
  expect(await drawn.evaluate((svg) => svg.outerHTML)).not.toContain("example.");
});

test("a refusal is in the card's language", async ({ page }) => {
  await card(page, 'code="XX" lang="ja"');
  await page.evaluate(async () => {
    const url = "/dist/element-define.js";
    await import(url);
  });
  await expect(page.locator("kuni-card [role=status]")).toHaveText("国コードか ISO 3166-2 の行政区画コードを指定してください。");
});
