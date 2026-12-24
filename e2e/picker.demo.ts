// <kuni-picker> in a form, from the built package: linked fields, a late answer, a town that is not listed, required, reset and stored values.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { serve } from "./demo.ts";

async function form(page: Page, attributes = "", before?: () => Promise<unknown>) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await serve(page);
  await before?.();
  await page.route("http://kuni.test/picker-test.html", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>Picker</title><script type="module" src="/dist/picker-define.js"></script></head>
<body><main><h1>Address</h1><form><kuni-picker ${attributes}></kuni-picker><button>Send</button></form></main></body></html>` }));
  await page.goto("http://kuni.test/picker-test.html");
  return errors;
}
const picker = (page: Page) => page.locator("kuni-picker");
const ready = (page: Page) => expect(picker(page)).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
const sent = (page: Page) => page.evaluate(() => Object.fromEntries(new FormData(document.querySelector("form")!)));
const valid = (page: Page) => page.evaluate(() => document.querySelector("form")!.checkValidity());

test("country, state and city are linked, sent by their names, and told in a change event", async ({ page }) => {
  const errors = await form(page, 'first="CA US"');
  await ready(page);
  await page.evaluate(() => document.addEventListener("change", (event) => { (window as unknown as { detail: unknown }).detail = (event as CustomEvent).detail; }));
  const country = page.getByLabel("Country");
  await expect(country.locator("option").nth(1)).toHaveText("Canada");
  await expect(country.locator("option").nth(2)).toHaveText("United States");
  await expect(page.getByLabel("Region")).toBeDisabled();
  await country.selectOption("CA");
  await page.getByLabel("Province").selectOption("CA-ON");
  await page.getByLabel("City").fill("Toronto");
  await expect(picker(page).locator("datalist option").first()).toHaveAttribute("value", "Toronto");
  await page.getByLabel("City").blur();
  expect(await sent(page)).toEqual({ country: "CA", state: "CA-ON", city: "Toronto" });
  await expect.poll(() => page.evaluate(() => (window as unknown as { detail: unknown }).detail)).toEqual({ country: "CA", state: "CA-ON", city: "Toronto", cityId: "Q172", countryName: "Canada", stateName: "Ontario" });
  await country.selectOption("US");
  await ready(page);
  expect(await sent(page)).toEqual({ country: "US", state: "", city: "" });
  await expect(page.getByLabel("State")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("a town that is not listed is kept, with no city id", async ({ page }) => {
  await form(page, 'country="CA" state="on" city-id-field="city_id" country-field="c" state-field="s" city-field="town"');
  await ready(page);
  await page.getByLabel("City").fill("Tinytown");
  expect(await sent(page)).toEqual({ c: "CA", s: "CA-ON", town: "Tinytown", city_id: "" });
  await page.getByLabel("Province").selectOption("CA-BC");
  await expect(page.getByLabel("City")).toHaveValue("Tinytown");
});

test("stored values fill it, and reset goes back to them", async ({ page }) => {
  await form(page, 'country="CA" state="CA-ON" city="Toronto" city-id-field="id"');
  await ready(page);
  await expect(page.getByLabel("Province")).toHaveValue("CA-ON");
  await expect.poll(() => sent(page)).toEqual({ country: "CA", state: "CA-ON", city: "Toronto", id: "Q172" });
  await page.getByLabel("Country").selectOption("JP");
  await page.getByLabel("Prefecture").selectOption("JP-13");
  await page.evaluate(() => document.querySelector("form")!.reset());
  await ready(page);
  await expect.poll(() => sent(page)).toEqual({ country: "CA", state: "CA-ON", city: "Toronto", id: "Q172" });
  await page.evaluate(() => { document.querySelector<HTMLElement & { value: unknown }>("kuni-picker")!.value = { country: "US", state: "US-WA", city: "Seattle" }; });
  await expect.poll(() => sent(page)).toMatchObject({ country: "US", state: "US-WA", city: "Seattle" });
});

test("required asks for each shown field, and not for states a country does not have", async ({ page }) => {
  await form(page, "required");
  await ready(page);
  expect(await valid(page)).toBe(false);
  await page.getByLabel("Country").selectOption("CA");
  await ready(page);
  expect(await valid(page)).toBe(false);
  await page.getByLabel("Province").selectOption("CA-ON");
  expect(await valid(page)).toBe(false);
  await page.getByLabel("City").fill("Tinytown");
  expect(await valid(page)).toBe(true);
  // A country with no states.
  await page.getByLabel("Country").selectOption("AI");
  await ready(page);
  await expect(picker(page).locator("select#state")).toBeHidden();
  await page.getByLabel("City").fill("The Valley");
  expect(await valid(page)).toBe(true);
});

test("the allowed list, hidden fields and disabled", async ({ page }) => {
  await form(page, 'countries="CA,US" country="JP" fields="country state"');
  await ready(page);
  await expect(page.getByLabel("Country").locator("option")).toHaveCount(3);
  await expect(page.getByLabel("Country")).toHaveValue("");
  await expect(picker(page).locator("input")).toBeHidden();
  expect(await sent(page)).toEqual({ country: "", state: "" });
  await picker(page).evaluate((element) => element.setAttribute("disabled", ""));
  await expect(page.getByLabel("Country")).toBeDisabled();
  expect(await sent(page)).toEqual({});
});

test("a late answer for the country before does not replace the present one", async ({ page }) => {
  let release: (value?: unknown) => void = () => undefined;
  const held = new Promise((resolve) => { release = resolve; });
  await form(page, "", () => page.route("http://kuni.test/dist/subdivisions/ca.js", async (route) => { await held; await route.fallback(); }));
  await ready(page);
  await page.getByLabel("Country").selectOption("CA");
  await page.getByLabel("Country").selectOption("JP");
  await ready(page);
  const late = page.waitForResponse("http://kuni.test/dist/subdivisions/ca.js");
  release();
  await late;
  await expect(page.getByLabel("Prefecture").locator("option")).toHaveCount(48);
});

test("keyboard alone fills it, and Enter in the city sends the form", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit's select takes no typed choice from a script");
  await form(page, "");
  await ready(page);
  await page.evaluate(() => document.querySelector("form")!.addEventListener("submit", (event) => { event.preventDefault(); document.body.dataset.sent = "yes"; }));
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Country")).toBeFocused();
  await page.keyboard.type("Canada");
  await ready(page);
  await expect(page.getByLabel("Country")).toHaveValue("CA");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Province")).toBeFocused();
  await page.keyboard.type("Ontario");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tinytown");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-sent", "yes");
  expect(await sent(page)).toEqual({ country: "CA", state: "CA-ON", city: "Tinytown" });
});

for (const [lang, theme] of [["en", "light"], ["ja", "dark"]] as const) {
  test(`${lang} and ${theme}: the words, a finger's size, no sideways scroll and no axe fault`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    await form(page, `lang="${lang}" theme="${theme}" country="JP" state="JP-13" required`);
    await ready(page);
    await expect(picker(page).locator("label")).toHaveText(lang === "ja" ? ["国", "都道府県", "市区町村"] : ["Country", "Prefecture", "City"]);
    if (testInfo.project.name.endsWith("phone")) {
      for (const control of await picker(page).locator("select, input").all()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await page.evaluate(() => { document.body.style.zoom = "2"; });
    const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(scroll).toBeLessThanOrEqual(width);
    await page.evaluate(() => { document.body.style.zoom = ""; });
    // The page's own unstyled button has too little contrast in WebKit's dark mode on Linux.
    expect((await new AxeBuilder({ page }).exclude("form > button").analyze()).violations).toEqual([]);
  });
}

test("the builder offers the picker with its own import", async ({ page }) => {
  await serve(page);
  await page.goto("http://kuni.test/builder.html?lang=en#make=picker&first=CA+US&show=react");
  await expect(page.locator("#bld-stage kuni-picker")).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
  const code = page.locator("#bld-embed [part=code]");
  await expect(code).toContainText('import "@johnmorrisdotca/kuni/picker/define";');
  await expect(code).toContainText('first="CA US"');
  await page.locator('#bld-embed button[data-kind="element"]').click();
  await expect(code).toContainText("dist/picker-define.js");
});

for (const scheme of ["light", "dark"] as const) {
  test(`the picker's words can be read on the demo's green panel in ${scheme}`, async ({ page }) => {
    await serve(page);
    await page.emulateMedia({ colorScheme: scheme });
    const read = () => picker(page).evaluate((element) => {
      const ink = document.createElement("i");
      ink.style.color = "var(--felt-ink)";
      element.parentElement!.append(ink);
      const colours = [...element.shadowRoot!.querySelectorAll("label, small")].map((one) => getComputedStyle(one).color);
      return { colours: [...new Set(colours)], ink: getComputedStyle(ink).color };
    });
    await page.goto("http://kuni.test/index.html#form");
    await ready(page);
    const form = await read();
    expect(form.colours).toEqual([form.ink]);
    await page.goto("http://kuni.test/builder.html");
    await page.getByRole("button", { name: /country, state and city picker/i }).click();
    await ready(page);
    const builder = await read();
    expect(builder.colours).toEqual([builder.ink]);
  });
}
