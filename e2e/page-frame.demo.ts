// The family's page frame (kazoku-ui's page-frame): every page of the demo says what it is, links home and shows its data's
// credits (with Statistics Canada's and the OECD's credits, which their terms ask for wherever the figures are shown),
// without opening a menu, on a desk and on a phone, with a title and a description of its own; the embed page has the
// small credit line in its corner.
import { readdirSync, readFileSync } from "node:fs";
import { pageProblems } from "@johnmorrisdotca/kazoku-ui/page-frame";
import { expect, test } from "@playwright/test";
import { FRAME_TEXTS, NOTICE } from "../scripts/page-frame.ts";
import { artwork } from "./artwork.ts";
import { serve } from "./demo.ts";

/** Each page, and what says it has finished drawing its map. */
const PAGES = [
  { path: "index.html", ready: "kazoku-page-header" },
  { path: "builder.html", ready: '#bld-stage kuni-card[data-ready="true"]' },
] as const;
const EMBEDS = ["embed/"];

test("every page the build wrote has a title, a description, the header and the credit line", () => {
  const pages = readdirSync("site").filter((file) => file.endsWith(".html") && file !== "api.html");
  expect(pages).toEqual(expect.arrayContaining(PAGES.map((one) => one.path)));
  for (const name of pages) {
    const html = readFileSync(`site/${name}`, "utf8");
    expect(pageProblems(html), name).toEqual(["no <kazoku-page-credits>: credit the page's data, or link to where it is credited"]);
    expect(html).toContain('<footer class="fam-foot">');
    expect(html).toContain(`href="${NOTICE}"`);
  }
  for (const path of EMBEDS)
    expect(pageProblems(readFileSync(`site/${path}index.html`, "utf8"), { embed: true }), path).toEqual([]);
});

for (const lang of ["en", "ja"] as const) {
  for (const { path, ready } of PAGES) {
    test(`${path} in ${lang} says what it is, links home, and shows its credits`, async ({ page }) => {
      await serve(page);
      await artwork(page);
      await page.goto(`http://kuni.test/${path}?lang=${lang}`);
      await expect(page.locator(ready)).toHaveCount(1);
      const { name, what } = FRAME_TEXTS[path][lang];
      const header = page.locator("kazoku-page-header");
      await expect(header).toContainText(name);
      await expect(header).toContainText(what);
      await expect(header.getByRole("link").first()).toBeVisible();
      await expect(page).toHaveTitle(lang === "ja" ? `${name}：${what}` : `${name}: ${what}`);
      const credits = page.locator("footer.fam-foot");
      await expect(credits).toBeVisible();
      await expect(credits).toContainText(
        "This does not constitute an endorsement by Statistics Canada of this product.",
      );
      await expect(credits).toContainText(
        "OECD (2026), Functional urban areas: population by age and sex, OECD Data Explorer, https://sdmx.oecd.org/public/rest/data/OECD.CFE.EDS,DSD_FUA_DEMO@DF_AGE_SEX (accessed on 2026-11-11).",
      );
      await expect(credits.locator(`a[href="${NOTICE}"]`)).toHaveAttribute("href", NOTICE);
      // once the map has drawn, nothing runs off the side of the page
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        .toBe(true);
    });
  }
}

for (const path of EMBEDS) {
  test(`${path} has the small credit line in its corner, linking the credits in a new tab`, async ({ page }) => {
    await serve(page);
    await artwork(page);
    await page.goto(`http://kuni.test/${path}?code=JP`);
    const credits = page.locator("kazoku-page-credits");
    await expect(credits).toBeVisible();
    await expect(credits).toHaveAttribute("embed", "");
    await expect(credits).toContainText("Unicode CLDR");
    await expect(credits.getByRole("link")).toHaveAttribute("href", NOTICE);
    await expect(credits.getByRole("link")).toHaveAttribute("target", "_blank");
  });
}

for (const { path, ready } of PAGES) {
  test(`the header of ${path} is as high in Japanese as in English, at every width`, async ({ page }) => {
    await serve(page);
    await artwork(page);
    const heights = { en: [] as number[], ja: [] as number[] };
    for (const lang of ["en", "ja"] as const) {
      await page.goto(`http://kuni.test/${path}?lang=${lang}`);
      await page.locator(ready).first().waitFor();
      for (const width of [390, 720, 800, 960, 1000, 1040, 1080, 1120, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        heights[lang].push(Math.round((await page.locator("header").first().boundingBox())?.height ?? 0));
      }
    }
    expect(heights.ja).toEqual(heights.en);
  });
}
