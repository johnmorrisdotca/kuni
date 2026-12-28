// The views beside "Look up": the country page, compare, every country, groupings, the quiz, the form widget, search
// by code and data quality. Each is opened by its address and by its tab, played as a person would, and held to
// the page's rules: no sideways scroll at a phone's width, finger-sized controls, light and dark.
import { Buffer } from "node:buffer";

import { expect, test, type Page } from "@playwright/test";

import { at, noSidewaysScroll, open, serve, tap, type } from "./demo.ts";

const VIEWS = ["country/JP", "compare/JP/GB", "table", "groupings/eu", "quiz/capital/4242", "form/JP", "quality"];

/** Open a view by its address and wait for it to be drawn. */
async function view(page: Page, address: string, lang = "en") {
  const errors = await open(page, `?lang=${lang}&help=off#/${address}`);
  await page.waitForSelector('main[data-view-ready="true"]');
  return errors;
}

/** Press a download button and read what the browser was handed. */
async function download(page: Page, box: string, kind: string) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator(at(box)).locator(`[data-kind="${kind}"]`).click()]);
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return { name: file.suggestedFilename(), text: Buffer.concat(chunks).toString("utf8") };
}

test("a country in Browse opens its own view and keeps the address", async ({ page }) => {
  const errors = await open(page, "?lang=en");
  await page.locator("#tab-browse").click();
  await page.locator('#countries a[href="#/country/JP"]').click();
  await expect(page.locator("#lookup")).toBeVisible();
  await expect(page.locator('[data-view="country"]')).toBeVisible();
  await expect(page).toHaveURL(/#\/country\/JP$/);
  expect(errors).toEqual([]);
});

test("the tabs open each view at its own address, and the address opens the view", async ({ page }, testInfo) => {
  const errors = await open(page, "?lang=en");
  await expect(page.locator(at("view-lookup"))).toBeVisible();
  for (const name of ["country", "compare", "table", "groupings", "quiz", "form", "quality", "lookup"]) {
    await tap(page, `[data-view-link="${name}"]`, testInfo);
    await expect(page).toHaveURL(new RegExp(`#/${name}`));
    await expect(page.locator(at(`view-${name}`))).toBeVisible();
    await expect(page.locator(`[data-view-link="${name}"]`)).toHaveAttribute("aria-current", "page");
  }
  await expect(page.locator(at("view-quiz"))).toBeHidden();
  expect(errors).toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
  test(`every view fits the page without a sideways scroll, in ${scheme}, and its controls are a finger tall on touch`, async ({ page }, testInfo) => {
    const size = testInfo.project.use.hasTouch === true ? [43.5, 43.5] : [35.5, 29.5];
    await page.emulateMedia({ colorScheme: scheme });
    for (const address of VIEWS) {
      const errors = await view(page, address, scheme === "dark" ? "ja" : "en");
      await noSidewaysScroll(page);
      const small = await page.evaluate(([wide, high]) =>
        [...document.querySelectorAll<HTMLElement>("main .view-body button, main .view-body input, main .view-body select, nav.views a")]
          .filter((one) => one.offsetParent !== null)
          .map((one) => ({ name: one.textContent!.trim() || one.id, ...one.getBoundingClientRect().toJSON() }))
          .filter((one) => one.height < high! || one.width < wide!),
        size,
      );
      expect(small, address).toEqual([]);
      expect(errors, address).toEqual([]);
    }
  });
}

test("the country page: names, outline with the capital, facts, neighbours that lead on, the time there, and a download", async ({ page }) => {
  const errors = await view(page, "country/FR");
  await expect(page.locator(at("country-title"))).toContainText("France");
  await expect(page.locator(at("country-title"))).toContainText("フランス");
  await expect(page.locator(at("country-outline")).locator("svg path").first()).toBeAttached();
  await expect(page.locator(at("country-outline")).locator("circle.capital-dot")).toHaveCount(1);
  await expect(page.locator(at("country-facts"))).toContainText("Paris");
  await expect(page.locator(at("country-facts"))).toContainText("Monday");
  await expect(page.locator(at("country-groupings"))).toContainText("EU");
  await expect(page.locator(at("country-zones")).locator("td").nth(1)).toHaveText(/\d\d:\d\d:\d\d/);
  const file = await download(page, "country-downloads", "json");
  expect(file.name).toBe("kuni-fr.json");
  expect(JSON.parse(file.text)[0]).toMatchObject({ alpha2: "FR", capital_ja: "パリ", driving_side: "right" });
  await page.locator(at("country-borders")).locator("a", { hasText: "Spain" }).click();
  await expect(page).toHaveURL(/#\/country\/ES$/);
  await expect(page.locator(at("country-title"))).toContainText("Spain");
  await page.goto("http://kuni.test/?lang=en#/country/JP");
  await page.waitForSelector('main[data-view-ready="true"]');
  await expect(page.locator(at("country-facts"))).toContainText("none: an island");
  expect(errors).toEqual([]);
});

test("in Japanese, a name written in kanji carries its reading as furigana", async ({ page }) => {
  const errors = await view(page, "country/JP", "ja");
  await expect(page.locator(at("country-title")).locator("ruby rt").first()).toHaveText("にほん");
  await expect(page.locator(at("country-facts")).locator("rt").filter({ hasText: /^とうきょう$/ })).toHaveCount(1);
  await expect(page.locator(at("country-facts"))).toContainText("左側通行");
  expect(errors).toEqual([]);
});

test("compare: two countries side by side, the distance between capitals, and swapping them", async ({ page }) => {
  const errors = await view(page, "compare/JP/GB");
  await expect(page.locator(at("compare-table"))).toContainText("km apart");
  await expect(page.locator(at("compare-table"))).toContainText("Tokyo");
  await expect(page.locator(at("compare-outline-0")).locator("svg")).toBeAttached();
  await page.locator(at("compare-swap")).click();
  await expect(page).toHaveURL(/#\/compare\/GB\/JP(\?|$)/);
  await expect(page.locator(at("compare-a"))).toHaveValue("GB");
  await page.locator(at("compare-b")).selectOption("KR");
  await expect(page).toHaveURL(/#\/compare\/GB\/KR(\?|$)/);
  expect(errors).toEqual([]);
});

test("every country: filter in either language, narrow by grouping, sort, and download the rows on show", async ({ page }) => {
  const errors = await view(page, "table");
  const rows = page.locator(at("table-rows")).locator("tr");
  await expect(rows).toHaveCount(250);
  await type(page, "table-filter", "ドイツ");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Germany");
  await type(page, "table-filter", "");
  await page.locator(at("table-grouping")).selectOption("eu");
  await expect(rows).toHaveCount(27);
  await expect(page.locator(at("table-count"))).toContainText("27");
  await page.locator('#table button[data-sort="population"]').click();
  await expect(rows.first()).toContainText("Germany");
  await page.locator('#table button[data-sort="population"]').click();
  await expect(rows.first()).toContainText("Malta");
  const csv = await download(page, "table-downloads", "csv");
  expect(csv.name).toBe("kuni-countries.csv");
  expect(csv.text.trim().split("\n")).toHaveLength(28);
  const markdown = await download(page, "table-downloads", "md");
  expect(markdown.name).toBe("kuni-countries.md");
  expect(markdown.text.split("\n")[1]).toMatch(/^\| --- /);
  const sql = await download(page, "table-downloads", "sql");
  expect(sql.name).toBe("kuni-countries.sql");
  expect(sql.text).toContain('CREATE TABLE "countries" (');
  expect(sql.text.match(/^INSERT INTO "countries"/gm)).toHaveLength(markdown.text.trim().split("\n").length - 2);
  const text = await download(page, "table-downloads", "txt");
  expect(text.text).toContain("Malta");
  expect(errors).toEqual([]);
});

test("groupings: a body's members now and on a day in the past, the candidates apart, and the regions inside a country", async ({ page }) => {
  const errors = await view(page, "groupings/eu");
  const members = page.locator(at("grouping-members")).locator("tbody tr");
  await expect(members).toHaveCount(27);
  await expect(page.locator(at("grouping-others"))).toContainText("Ukraine");
  await page.locator(at("grouping-day")).fill("2019-06-30");
  await page.locator(at("grouping-day")).dispatchEvent("change");
  await expect(page.locator(at("grouping-members")).locator("tbody tr")).toHaveCount(28);
  await expect(page.locator(at("grouping-members"))).toContainText("GB");
  await expect(members.filter({ has: page.getByRole("cell", { name: "GB", exact: true }) })).toContainText("1973-01-01");
  await page.locator(at("grouping-pick")).selectOption("middle-east");
  await expect(page).toHaveURL(/#\/groupings\/middle-east$/);
  await expect(page.locator(at("grouping-note"))).toContainText("No definition is agreed");
  const file = await download(page, "grouping-downloads", "json");
  const downloaded = JSON.parse(file.text) as { code: string }[];
  expect(downloaded.map((one) => one.code)).toContain("EG");
  await page.goto("http://kuni.test/?lang=ja#/groupings/jp-kanto");
  await page.waitForSelector('main[data-view-ready="true"]');
  await expect(page.locator(at("grouping-members"))).toContainText("東京都");
  await expect(page.locator(at("grouping-head"))).toContainText("関東地方");
  expect(errors).toEqual([]);
});

test("groupings: a day lists the members whose joining day is unknown apart from the members, and none when all are known", async ({ page }) => {
  const errors = await view(page, "groupings/brics");
  const day = async (value: string) => {
    await page.locator(at("grouping-day")).fill(value);
    await page.locator(at("grouping-day")).dispatchEvent("change");
  };
  await expect(page.locator(at("grouping-unknown"))).toHaveCount(0);
  await day("2025-06-30");
  await expect(page.locator(at("grouping-unknown"))).toContainText("Joining day unknown on this date (1)");
  await expect(page.locator(at("grouping-unknown-list"))).toContainText("Indonesia");
  await expect(page.locator(at("grouping-members"))).not.toContainText("Indonesia");
  await expect(page.locator(at("grouping-members"))).toContainText("Egypt");
  await expect(page.locator(at("grouping-count"))).toContainText("9 members on 2025-06-30");
  await page.getByRole("button", { name: "Today" }).click();
  await expect(page.locator(at("grouping-unknown"))).toHaveCount(0);
  await page.locator(at("grouping-pick")).selectOption("eu");
  await day("2019-06-30");
  await expect(page.locator(at("grouping-members")).locator("tbody tr")).toHaveCount(28);
  await expect(page.locator(at("grouping-unknown"))).toHaveCount(0);
  await page.goto("http://kuni.test/?lang=ja#/groupings/brics");
  await page.waitForSelector('main[data-view-ready="true"]');
  await day("2025-06-30");
  await expect(page.locator(at("grouping-unknown"))).toContainText("この日の加盟は不明（1）");
  await expect(page.locator(at("grouping-unknown-list"))).toContainText("インドネシア");
  expect(errors).toEqual([]);
});

test("the Japanese quiz reveals readings only after an answer", async ({ page }) => {
  const errors = await view(page, "quiz/capital/720", "ja");
  const question = page.locator(at("quiz-question"));
  const choices = page.locator(at("quiz-choices"));
  const japan = choices.locator('[data-code="JP"]');
  await expect(question).toHaveAttribute("data-answer", "JP");
  await expect(question.locator("rt")).toHaveCount(0);
  await expect(choices.locator("rt")).toHaveCount(0);
  await japan.click();
  await expect(question.locator("rt")).toHaveText("にほん");
  await expect(japan.locator("rt")).toHaveText("とうきょう");
  await expect(japan).toHaveAccessibleName("東京");
  const results = await download(page, "quiz-downloads", "csv");
  expect(results.text).toContain("東京");
  expect(results.text).not.toMatch(/<ruby>|とうきょう|にほん/);
  expect(errors).toEqual([]);
});

test("the quiz: a seed gives the same questions, a right answer adds to the streak and a wrong one ends it", async ({ page }) => {
  const errors = await view(page, "quiz/capital/4242");
  const question = page.locator(at("quiz-question"));
  const first = (await question.textContent())!;
  const answer = await question.getAttribute("data-answer");
  await page.locator(at("quiz-choices")).locator(`[data-code="${answer}"]`).click();
  await expect(page.locator(at("quiz-feedback"))).toHaveText("Right!");
  await expect(page.locator(at("quiz-streak"))).toHaveText("1");
  await page.locator(at("quiz-next")).click();
  await expect(page.locator(at("quiz-number"))).toContainText("Question 2");
  const second = await question.getAttribute("data-answer");
  await page.locator(at("quiz-choices")).locator(`button:not([data-code="${second}"])`).first().click();
  await expect(page.locator(at("quiz-streak"))).toHaveText("0");
  await expect(page.locator(at("quiz-right"))).toHaveText("1/2");
  await expect(page.locator(at("quiz-link"))).toContainText("#/quiz/capital/4242");
  const results = await download(page, "quiz-downloads", "csv");
  expect(results.text.trim().split("\n")).toHaveLength(3);
  // The same link, opened again, asks the same first question.
  await page.reload();
  await page.waitForSelector('main[data-view-ready="true"]');
  await expect(question).toHaveText(first);
  for (const kind of ["subdivision", "calling"]) {
    await page.locator(at("quiz-kinds")).locator(`[data-kind="${kind}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#/quiz/${kind}/\\d+$`));
    await expect(page.locator(at("quiz-choices")).locator("button")).toHaveCount(4);
  }
  expect(errors).toEqual([]);
});

test("the quiz asks eleven more kinds of question, each from the seed, with a right answer among the choices", async ({ page }) => {
  const errors = await view(page, "quiz/country/4242");
  const question = page.locator(at("quiz-question"));
  const choices = page.locator(at("quiz-choices")).locator("button");
  await expect(page.locator(at("quiz-kinds")).locator("button")).toHaveCount(14);
  const kinds = { country: 4, "state-capital": 4, domain: 4, currency: 4, language: 4, "largest-city": 4, borders: 4, continent: 4, driving: 2, population: 2, area: 2 };
  for (const [kind, count] of Object.entries(kinds)) {
    await page.locator(at("quiz-kinds")).locator(`[data-kind="${kind}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#/quiz/${kind}/4242$`));
    await page.waitForSelector('main[data-view-ready="true"]');
    await expect(page.locator(at("quiz-kinds")).locator(`[data-kind="${kind}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(choices).toHaveCount(count);
    for (const text of await choices.allTextContents()) expect(text.trim(), kind).not.toBe("");
    const answer = await question.getAttribute("data-answer");
    await page.locator(at("quiz-choices")).locator(`[data-code="${answer}"]`).click();
    await expect(page.locator(at("quiz-feedback"))).toContainText("Right!");
    await expect(page.locator(at("quiz-streak"))).toHaveText("1");
  }
  // Which of two shows the figures once it is answered.
  await expect(page.locator(at("quiz-feedback"))).toContainText("km²");
  // The same link asks the same question in Japanese, in Japanese words.
  const asked = await question.getAttribute("data-answer");
  await page.goto("http://kuni.test/?lang=ja#/quiz/driving/4242");
  await page.waitForSelector('main[data-view-ready="true"]');
  expect((await choices.allTextContents()).map((text) => text.trim()).sort()).toEqual(["右側通行", "左側通行"]);
  expect(asked).not.toBeNull();
  expect(errors).toEqual([]);
});

test("the form view: the picker in either language, a typed name picks the country, and the code is there to copy", async ({ page }) => {
  const errors = await view(page, "form/JP");
  const picker = page.locator(at("form-picker"));
  await expect(picker.locator("select#state option")).toHaveCount(48);
  await picker.locator("select#country").selectOption("CA");
  await expect(picker.locator("select#state option")).toHaveCount(14);
  await picker.locator("select#state").selectOption("CA-ON");
  await picker.locator("input#city").fill("Tinytown");
  await expect(page.locator(at("form-output"))).toContainText('"state": "CA-ON"');
  await expect(page.locator(at("form-output"))).toContainText('"city": "Tinytown"');
  await expect(page.locator(at("form-snippet"))).toContainText('<kuni-picker country="CA" state="CA-ON" city="Tinytown"></kuni-picker>');
  for (const [kind, holds] of [["react", "return <form><kuni-picker"], ["vue", "<template>"], ["svelte", "<form><kuni-picker"], ["angular", "CUSTOM_ELEMENTS_SCHEMA"], ["html", "cdn.jsdelivr.net/npm/@johnmorrisdotca/kuni@1/dist/picker-define.js"]]) {
    await page.locator(at("form-code")).locator(`[data-value="${kind}"]`).click();
    await expect(page.locator(at("form-snippet"))).toContainText(holds);
  }
  await page.locator(at("form-lang")).locator('[data-value="ja"]').click();
  await expect(picker.locator("select#state")).toContainText("オンタリオ州");
  await expect(picker.locator("select#state")).toHaveValue("CA-ON");
  await type(page, "form-typed", "Holland");
  await expect(picker.locator("select#country")).toHaveValue("NL");
  await expect(page.locator(at("form-typed-answer"))).toContainText("NL");
  await expect(page.locator(at("form-output"))).toContainText('"country": "NL"');
  await expect(picker.locator("select#state option")).not.toHaveCount(1);
  const regions = await download(page, "form-downloads-regions", "csv");
  expect(regions.name).toBe("kuni-nl-regions.csv");
  expect(regions.text).toContain("NL-");
  expect(errors).toEqual([]);
});

test("search by calling code, currency and domain lists every country that uses it", async ({ page }) => {
  const errors = await open(page, "?lang=en");
  await type(page, "search-input", "+1");
  expect(await page.locator(at("search-list")).locator("li").count()).toBeGreaterThan(20);
  await page.locator(at("search-by")).locator('[data-by="currency"]').click();
  await type(page, "search-input", "eur");
  await expect(page.locator(at("search-list"))).toContainText("Germany");
  await page.locator(at("search-by")).locator('[data-by="tld"]').click();
  await type(page, "search-input", ".uk");
  await expect(page.locator(at("search-list")).locator("li")).toHaveCount(1);
  await expect(page.locator(at("search-list"))).toContainText("UK");
  await type(page, "search-input", ".zz");
  await expect(page.locator(at("search-answer"))).toContainText("No country uses that");
  expect(errors).toEqual([]);
});

test("data quality: the counts, the gaps by country, the disagreements and the facts no source gives", async ({ page }) => {
  const errors = await view(page, "quality");
  await expect(page.locator(at("quality-cards"))).toContainText("3,542/3,594");
  await expect(page.locator(at("quality-gaps"))).toContainText("Estonia");
  expect(await page.locator(at("quality-disagreements")).locator("tbody tr").count()).toBeGreaterThan(100);
  await expect(page.locator(at("quality-fact-gaps"))).toContainText("Antarctica");
  await expect(page.locator(at("quality-bodies"))).toContainText("NATO");
  expect(errors).toEqual([]);
});

test("an address that names no view, or holds a stray percent sign, still opens the page", async ({ page }) => {
  await serve(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  for (const hash of ["#/constructor", "#/country/%", "#/toString/x"]) {
    await page.goto("about:blank");
    await page.goto(`http://kuni.test/index.html${hash}`);
    await page.waitForSelector('main[data-ready="true"]');
  }
  expect(errors).toEqual([]);
});

test("a shared quiz link gives the same choices when it is opened again before the cities are in", async ({ page }) => {
  // With the lists filled twice, seed 2 is one of those that offer other cities.
  const choices = page.locator(at("quiz-choices"));
  const go = (hash: string) => page.evaluate((to) => { location.hash = to; }, hash);
  const errors = await view(page, "quiz/capital/1");
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("http://kuni.test/dist/cities/1m.js", async (route) => { await held; await route.fallback(); });
  const wanted = page.waitForRequest("http://kuni.test/dist/cities/1m.js");
  await go("#/quiz/largest-city/5");
  await wanted;
  await go("#/quiz/largest-city/2");
  await expect(page).toHaveURL(/largest-city\/2$/);
  release();
  await expect(page.locator(at("quiz-link"))).toContainText("largest-city/2");
  const raced = await choices.textContent();
  await page.reload();
  await page.waitForSelector('main[data-view-ready="true"]');
  await expect(page.locator(at("quiz-link"))).toContainText("largest-city/2");
  expect(await choices.textContent()).toBe(raced);
  expect(errors).toEqual([]);
});

test("the data quality view asks again after a download that failed", async ({ page }) => {
  await serve(page);
  let failed = false;
  await page.route("http://kuni.test/quality.json", async (route) => {
    if (failed) return route.fallback();
    failed = true;
    return route.abort();
  });
  await page.goto("http://kuni.test/index.html#/quality");
  await expect.poll(() => failed).toBe(true);
  await page.evaluate(() => { location.hash = "#/lookup"; });
  await page.evaluate(() => { location.hash = "#/quality"; });
  await expect(page.locator(at("quality-bodies"))).toContainText("NATO");
});

test("the form's code holds no backtick or dollar sign of what was typed", async ({ page }) => {
  await view(page, "form/JP");
  await page.locator(`${at("form-picker")} input`).fill("a`b$c");
  await page.locator(at("form-code")).locator('[data-value="angular"]').click();
  await expect(page.locator(at("form-snippet"))).toContainText('city="a&#96;b&#36;c"');
});
