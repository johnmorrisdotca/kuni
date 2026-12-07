import { expect, test } from "@playwright/test";
import { cardDrawn, serve } from "./demo.ts";
import { artwork } from "./artwork.ts";
import type { KuniCard } from "../src/element.ts";

declare global {
  interface Window {
    sameClass: boolean;
    messages: { type: string; detail: unknown }[];
    finishOldFlag: (svg: string) => void;
  }
}

test("the shared card builder composes Hata and Chizu and writes every host format", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await serve(page); const requests = await artwork(page);
  await page.goto("http://kuni.test/builder.html?lang=en");
  const card = page.locator("#bld-stage kuni-card");
  await cardDrawn(card);
  await expect(card.locator('[data-field="name"]')).toHaveText("Japan");
  await expect(card.locator(".flag svg")).toBeVisible();
  await expect(card.locator(".map svg")).toBeVisible();
  for (const format of ["element", "iframe", "module", "react", "vue", "svelte", "angular", "html", "url"]) {
    await page.locator(`[data-testid="bld-embed"] button[data-kind="${format}"]`).click();
    await expect(page.locator('[data-testid="bld-embed"] [part="code"]')).not.toHaveText("");
  }
  expect(requests.some((url) => url.includes("hata@1"))).toBe(true);
  expect(requests.some((url) => url.includes("chizu@1"))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("subdivision cards use their own dated facts and map while marking country fields", async ({ page }) => {
  await serve(page); await artwork(page);
  await page.goto("http://kuni.test/embed/?code=JP-13&fields=name+codes+flag+map+capital+population+currency&lang=ja&theme=dark");
  const card = page.locator("kuni-card");
  await cardDrawn(card);
  await expect(card.locator('[data-field="name"]')).toHaveAccessibleName("東京都");
  await expect(card.locator('[data-field="name"] rt')).toHaveText("とうきょうと");
  await expect(card.locator('[data-field="codes"] dd')).toHaveText("JP-13");
  await expect(card.locator('[data-field="population"] dd')).toContainText("2022");
  await expect(card.locator('[data-field="currency"] dt')).toHaveText("通貨（国）");
  await expect(card.locator('.map .cz-region[data-code="13"]').first()).toHaveAttribute("data-tone", "selected");
  expect(await card.evaluate((element) => (element as HTMLElement).style.colorScheme)).toBe("dark");
});

test("plain facts need no artwork request, query values are validated and labels remain text", async ({ page }) => {
  await serve(page); const requests = await artwork(page);
  const label = '<img src=x onerror="bad">';
  await page.goto(`http://kuni.test/embed/?code=JPN&fields=name+codes+capital&theme=invalid&width=Infinity&label=${encodeURIComponent(label)}`);
  const card = page.locator("kuni-card"); await cardDrawn(card);
  await expect(card.locator("article")).toHaveAttribute("aria-label", label);
  await expect(card.locator('[data-field="codes"] dd')).toHaveText("JP · JPN · 392");
  expect(requests).toEqual([]); expect(await page.locator("img").count()).toBe(0);
  await expect(card).not.toHaveAttribute("width", /.*/); await expect(card).not.toHaveAttribute("theme", /.*/);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await card.evaluate(async (element) => {
    const { KuniCard, defineCard } = await import("../dist/element.js" as string) as typeof import("../src/element.ts");
    defineCard("article-card"); defineCard("article-card");
    window.sameClass = element instanceof KuniCard;
    const card = element as KuniCard;
    card.code = "CA"; card.fields = ["name", "codes"]; card.width = 240;
  });
  await expect(card.locator('[data-field="name"]')).toHaveText("Canada");
  expect(await page.evaluate(() => window.sameClass)).toBe(true);
});

test("load events forward the same JSON-safe detail and unavailable artwork preserves facts", async ({ page }) => {
  await serve(page);
  await page.route("https://cdn.jsdelivr.net/npm/**", (route) => route.fulfill({ status: 404, body: "" }));
  await page.route("http://host.test/", (route) => route.fulfill({ contentType: "text/html", body: '<script>window.messages=[];addEventListener("message",event=>{if(event.origin==="http://kuni.test")messages.push(event.data);});</script><iframe src="http://kuni.test/embed/?code=JP&fields=name+flag+capital" width="360" height="500"></iframe>' }));
  await page.goto("http://host.test/");
  const card = page.frameLocator("iframe").locator("kuni-card");
  await cardDrawn(card);
  await expect(card.locator('.flag')).toContainText("Unavailable");
  await expect(card.locator('[data-field="capital"] dd')).toHaveText("Tokyo");
  await expect.poll(() => page.evaluate(() => window.messages.some((message) => message.type === "kuni-load"))).toBe(true);
  const message = await page.evaluate(() => window.messages.find((made) => made.type === "kuni-load"));
  expect(message!.detail).toEqual({ code: "JP", country: "JP", fields: ["name", "flag", "capital"] });
  expect(JSON.parse(JSON.stringify(message))).toEqual(message);
});

test("a late artwork response cannot replace a new card, and host SVGs discard active content", async ({ page }) => {
  await serve(page);
  await page.goto("http://kuni.test/embed/?fields=name+codes");
  const card = page.locator("kuni-card"); await cardDrawn(card);
  await card.evaluate((element) => {
    const card = element as KuniCard;
    card.options = { flag: (code) => code === "JP" ? new Promise((resolve) => { window.finishOldFlag = resolve; }) : Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="bad"><script>bad</script><rect width="10" height="10"/></svg>') };
    card.fields = "name flag";
  });
  await expect.poll(() => page.evaluate(() => typeof window.finishOldFlag)).toBe("function");
  await card.evaluate((element) => { (element as KuniCard).code = "CA"; });
  await cardDrawn(card);
  await page.evaluate(() => window.finishOldFlag('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle r="2"/></svg>'));
  await expect(card.locator('[data-field="name"]')).toHaveText("Canada");
  await expect(card.locator(".flag rect")).toHaveCount(1);
  await expect(card.locator(".flag circle,.flag script")).toHaveCount(0);
  await expect(card.locator(".flag svg")).not.toHaveAttribute("onload", /.*/);
});


test("copied iframe code fits a narrow article without inner scrolling", async ({ page }) => {
  await serve(page); await artwork(page);
  await page.goto("http://kuni.test/builder.html?lang=en");
  await cardDrawn(page.locator("#bld-stage kuni-card"));
  await page.locator('[data-testid="bld-embed"] button[data-kind="iframe"]').click();
  const code = (await page.locator('[data-testid="bld-embed"] [part="code"]').textContent())!.replaceAll("https://johnmorrisdotca.github.io/kuni/", "http://kuni.test/").replace('loading="lazy"', '');
  await page.route("http://article.test/", (route) => route.fulfill({ contentType: "text/html", body: `<style>body{margin:0;width:320px}</style>${code}` }));
  await page.goto("http://article.test/");
  await cardDrawn(page.frameLocator("iframe").locator("kuni-card"));
  const child = page.frames().find((frame) => frame.url().startsWith("http://kuni.test/embed/"));
  expect(await child!.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight && document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("native IOC codes display without adding withdrawn countries to current cards", async ({ page }) => {
  await serve(page);
  await page.goto("http://kuni.test/embed/?code=DE&fields=name%20codes%20ioc");
  const card = page.locator("kuni-card");
  await cardDrawn(card);
  await expect(card.locator('[data-field="ioc"] dd')).toHaveText("GER");
  await page.goto("http://kuni.test/embed/?code=JP-13&fields=name%20ioc");
  await cardDrawn(card);
  await expect(card.locator('[data-field="ioc"]')).toContainText("(country)");
  await expect(card.locator('[data-field="ioc"] dd')).toHaveText("JPN");
  await page.goto("http://kuni.test/embed/?code=SU&fields=name%20ioc");
  await expect(card.getByRole("status")).toContainText("country code");
});


test("card colours and capital markers restore from builder links and frame code", async ({ page }) => {
  await serve(page); await artwork(page);
  await page.goto("http://kuni.test/builder.html?lang=en");
  const card = page.locator("#bld-stage kuni-card");
  // the first card is drawn before anything changes, and then the one that carries the new choices
  await cardDrawn(card);
  await page.locator("#opt-colors").fill("JP:#2f6b4f");
  await page.locator("#opt-capital").click();
  await expect(card).toHaveAttribute("colors", "JP:#2f6b4f");
  await expect(card).toHaveAttribute("capital", "false");
  await cardDrawn(card);
  await expect(card.locator('.map .cz-region[data-code="JP"]').first()).toHaveAttribute("data-color", "#2f6b4f");
  await expect(card.locator('[data-group="capitals"]')).toHaveCount(0);
  await expect(card.locator('[data-field="capital"]')).toBeVisible();
  await page.goto(page.url());
  await expect(page.locator("#opt-colors")).toHaveValue("JP:#2f6b4f");
  await expect(page.locator("#opt-capital")).toHaveAttribute("aria-pressed", "false");
  await page.locator('[data-testid="bld-embed"] button[data-kind="url"]').click();
  const frame = (await page.locator('[data-testid="bld-embed"] [part="code"]').textContent())!.replace("https://johnmorrisdotca.github.io/kuni/", "http://kuni.test/");
  await page.goto(frame);
  const embedded = page.locator("kuni-card");
  await cardDrawn(embedded);
  await expect(embedded.locator('.map .cz-region[data-code="JP"]').first()).toHaveAttribute("data-color", "#2f6b4f");
  await expect(embedded.locator('[data-group="capitals"]')).toHaveCount(0);
  await embedded.evaluate((element) => { (element as KuniCard).capital = true; });
  await expect(embedded.locator('[data-group="capitals"]').first()).toBeVisible();
  await page.goto("http://kuni.test/embed/?colors=JP:url(evil)&capital=invalid&fields=name");
  await expect(page.locator("kuni-card")).not.toHaveAttribute("colors", /.*/);
  await expect(page.locator("kuni-card")).not.toHaveAttribute("capital", /.*/);
});
