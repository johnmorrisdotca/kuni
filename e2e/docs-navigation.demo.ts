import { expect,test } from "@playwright/test";
import { artwork } from "./artwork.ts";
import { serve } from "./demo.ts";
for(const file of ["index.html","builder.html"]){
 test(`Docs follows initial and live language on ${file}`,async({page})=>{
  await serve(page);await artwork(page);await page.goto(`http://kuni.test/${file}?lang=ja`);
  const desktop = page.locator('header nav > a[data-say="pageDocs"]');
  const mobile = !(await desktop.isVisible());
  const docs = mobile ? page.locator('header kazoku-menu.fam-menu [data-say="pageDocs"]') : desktop;
  await expect(docs).toHaveText("ドキュメント");await expect(docs).toHaveAttribute("href","docs/ja/index.html");
  await page.locator("kazoku-language-picker .opener").click();
  await page.locator('kazoku-language-picker [data-v="en"]').click();await expect(docs).toHaveAttribute("href","docs/index.html");
  await page.locator("kazoku-language-picker .opener").click();
  await page.locator('kazoku-language-picker [data-v="ja"]').click();
  if (mobile) await page.locator("header kazoku-menu.fam-menu button.opener").click();
  await docs.click();
  await expect(page).toHaveURL("http://kuni.test/docs/ja/index.html");
  await expect(page.locator("html")).toHaveAttribute("lang","ja");
 });
}

test("the city guide shows the readings supplied for its Japanese examples", async ({ page }) => {
  await serve(page);
  await page.goto("http://kuni.test/docs/guides/cities.html");
  await expect(page.locator("main ruby rt")).toHaveText(["とうきょう", "とうきょうと", "おおさか", "おおさかし", "ほんこん"]);
  await expect(page.locator("main")).toContainText("上海市");
});
