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

test("nothing in a host's SVG can bring a link back, run or load from outside", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (request.url().includes("example.com")) asked.push(request.url()); });
  await page.route("https://example.com/**", (route) => route.fulfill({ body: "" }));
  await card(page, 'code="JP" fields="flag"');
  await page.evaluate(async () => {
    const host = document.querySelector("kuni-card") as HTMLElement & { options: unknown };
    const out = "https://example.com";
    host.options = { flag: async () => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://www.w3.org/1999/xlink" xmlns:h="http://www.w3.org/1999/xhtml" viewBox="0 0 2 2">
      <a><set attributeName="href" to="${out}/set"/><animate attributeName="x:href" values="${out}/animate"/><set attributeName=" XLink:HREF " to="${out}/case"/><rect width="2" height="2"/></a>
      <h:img src="${out}/img"/><h:link rel="stylesheet" href="#x"/><h:style>rect { fill: url(${out}/hstyle) }</h:style>
      <rect fill="url(${out}/fill.svg#a)" style="cursor: url(${out}/cursor), auto"/><rect style="background-image: image-set('${out}/set.png' 1x)"/><rect style="fill: u\\72l(${out}/escaped)"/>
      <style>rect { mask: \\75rl(${out}/sheet) }</style>
      <g xml:base="${out}/"><a href="#there"><rect width="1" height="1"/></a></g>
      <linearGradient id="kept"><stop offset="0"/></linearGradient><rect id="painted" fill="url(#kept)" style="stroke: url('#kept')" width="1" height="1"><set attributeName="fill" to="red"/></rect></svg>` };
    const url = "/dist/element-define.js";
    await import(url);
  });
  const drawn = page.locator("kuni-card svg");
  await expect(drawn).toBeAttached();
  const markup = await drawn.evaluate((svg) => svg.outerHTML);
  expect(markup).not.toContain("example.");
  expect(markup).toContain('fill="url(#kept)"');
  expect(markup).toContain("url('#kept')");
  expect(markup).toContain('attributeName="fill"');
  expect(asked).toEqual([]);
});

test("a size that is not one is drawn at the medium width", async ({ page }) => {
  await card(page, 'code="JP" fields="name" size="toString"');
  await page.evaluate(async () => {
    const url = "/dist/element-define.js";
    await import(url);
  });
  await expect(page.locator("kuni-card")).toHaveAttribute("style", /width: 360px/);
});
