// Builds the static demo for GitHub Pages into ./site: the page, written here from the family's shared header
// and footer, with the family's stylesheet, Kuni's own, the page's script and the compiled package (its ESM
// files only) beside it.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { pageCreditsHtml, pageHeaderHtml, pageTitle } from "@johnmorrisdotca/kazoku-ui/page-frame";
import { build } from "esbuild";

import { API_CSS, apiPage } from "./api.ts";
import { BUILDER_DESCRIPTION, EMBED_CREDITS, FRAME_CREDITS, FRAME_TEXTS, INDEX_DESCRIPTION, NOTICE } from "./page-frame.ts";
import { FACT_GAPS } from "./facts-config.ts";
import { FAMILY_SCRIPT, FAMILY_EMBED_BUILDER_WORDS, familyEmbedBuilder, familyFooter, familyHead, familyHeader, familyUnreviewed } from "@johnmorrisdotca/kazoku-ui/family-template";
import { publishThumbnails, thumbnailHead } from "./family-thumbnail.mjs";

const { capitalCities } = await import(new URL("../dist/cities/capitals.js", import.meta.url).href) as typeof import("../src/cities/capitals.ts");
const { default: hongKongCities } = await import(new URL("../dist/cities/hk.js", import.meta.url).href) as typeof import("../src/cities/hk.ts");
const { groupings } = await import(new URL("../dist/groupings.js", import.meta.url).href) as typeof import("../src/groupings.ts");
const { countries, country } = await import(new URL("../dist/index.js", import.meta.url).href) as typeof import("../src/index.ts");
const { loadSubdivisionFacts } = await import(new URL("../dist/subdivision-facts.js", import.meta.url).href) as typeof import("../src/subdivision-facts.ts");

const id = "kuni";
const ALT = "Kuni: the outlines of Japan, Canada, Italy and Brazil with their capitals marked, their ISO codes and their names in English and Japanese.";


const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%232f5d4a'/%3E%3Ccircle cx='50' cy='50' r='28' fill='none' stroke='%23f3efe4' stroke-width='5'/%3E%3Cpath d='M22 50h56M50 22c-10 9-14 18-14 28s4 19 14 28c10-9 14-18 14-28s-4-19-14-28z' fill='none' stroke='%23f3efe4' stroke-width='5'/%3E%3C/svg%3E";

const uses = [
  `import { country, countryByName } from "@johnmorrisdotca/kuni";`,
  `countryByName("ドイツ")?.alpha2  // "DE"; also "Germany", "Deutschland"`,
  `countryByName("Holland")?.name.ja  // "オランダ"`,
  `country("JP")?.callingCode  // "+81"`,
  `import prefectures from "@johnmorrisdotca/kuni/subdivisions/jp";  // 47, about 3 KB`,
  `subdivisionByName("オンタリオ州", { country: "CA" })?.code  // "CA-ON"`,
  `subdivisionTypeLabel("JP-13", "ja")  // "都"`,
  `await loadSubdivisions("CA")  // 13, loaded when asked`,
];
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** An option row: a label and the field, with the help line the Help switch shows in either language. */
type Help = readonly [en: string, ja: string];
const row = (help: Help, content: string) => `<div class="fam-row" data-help-en="${escapeHtml(help[0])}" data-help-ja="${escapeHtml(help[1])}">${content}</div>`;
const field = (name: string, key: string, value: string) =>
  `<label class="fam-label" for="${name}" data-say="${key}"></label><input id="${name}" class="fam-field" data-testid="${name}" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" value="${escapeHtml(value)}" />`;
const examples = (name: string, help: Help) => `<div class="fam-seg" role="group" data-say-label="examples" id="${name}-examples" data-testid="${name}-examples" data-help-en="${escapeHtml(help[0])}" data-help-ja="${escapeHtml(help[1])}"></div>`;

/** A lookup's panel: its title and import, what it does, the field, the examples, the answer and the call. */
const panel = ({ name, entry, fields, help, exampleHelp, answer }: {
  name: string;
  entry: string;
  fields: string;
  help: Help;
  exampleHelp: Help;
  answer?: string;
}) => `<section class="fam-panels lookup" id="${name}" aria-labelledby="${name}-title" data-testid="${name}-panel">
        <div class="fam-panel">
          <h2 id="${name}-title"><span data-say="${name}_title"></span> <code>${entry}</code></h2>
          <p class="blurb" data-say="${name}_blurb"></p>
          ${row(help, fields)}
          ${examples(name, exampleHelp)}
          ${answer ?? `<div class="answer" id="${name}-answer" data-testid="${name}-answer" aria-live="polite"></div>`}
          <pre class="call" id="${name}-call" data-testid="${name}-call" aria-label="the call"></pre>
        </div>
      </section>`;

const panels = [
  panel({
    name: "find",
    entry: "@johnmorrisdotca/kuni",
    fields: field("find-input", "input", "ドイツ"),
    help: ["Type a country's name, in English or Japanese, or a code. Its codes, names, flag and the rest are shown.", "英語か日本語の国名、またはコードを入力します。コード、名前、国旗などが表示されます。"],
    exampleHelp: ["Fill the box with an example: names in either language, in kana, another name for a country, a code.", "入力欄に例を入れます：英語や日本語の国名、かな書きの国名、別名、コード。"],
  }),
  panel({
    name: "list",
    entry: "/load",
    fields: `<label class="fam-label" for="list-country" data-say="list_country"></label><select id="list-country" class="fam-field" data-testid="list-country"></select>
          <div class="fam-seg" role="group" id="list-level" data-testid="list-level" data-say-label="list_level"><button type="button" data-level="1" data-say="level_1"></button><button type="button" data-level="all" data-say="level_all"></button></div>`,
    help: ["Pick a country, and whether to see its first level only or every level below it too.", "国を選び、第一級だけを見るか、その下の階層まで見るかを選びます。"],
    exampleHelp: ["Pick an example country: Japan, the United States, Canada, France, the United Kingdom, Slovenia.", "例の国を選びます：日本、アメリカ、カナダ、フランス、イギリス、スロベニア。"],
    answer: `<p class="fam-muted" id="list-country-name" hidden></p>
          <div class="list-box" id="list-box" data-testid="list-box" tabindex="0" aria-labelledby="list-title">
            <table><thead><tr><th scope="col" data-say="col_code"></th><th scope="col" data-say="col_en"></th><th scope="col" data-say="col_ja"></th></tr></thead><tbody id="list-rows" data-testid="list-rows"></tbody></table>
          </div>
          <p class="summary" id="list-summary" data-testid="list-summary" aria-live="polite"></p>`,
  }),
  panel({
    name: "search",
    entry: "@johnmorrisdotca/kuni",
    fields: `<label class="fam-label" for="search-input" data-say="input"></label><input id="search-input" class="fam-field" data-testid="search-input" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" value="+81" />
          <div class="fam-seg" role="group" id="search-by" data-testid="search-by" data-say-label="search_by"><button type="button" data-by="calling" data-say="find_calling"></button><button type="button" data-by="currency" data-say="find_currency"></button><button type="button" data-by="tld" data-say="find_tld"></button></div>`,
    help: ["Choose what to search by, a calling code, a currency or a domain, and type it. Every country that uses it is listed.", "国番号・通貨・ドメインのどれで探すかを選んで入力します。それを使っている国をすべて表示します。"],
    exampleHelp: ["Fill the box with an example of the kind chosen.", "選んだ種類の例を入力欄に入れます。"],
  }),
  panel({
    name: "code",
    entry: "/subdivisions",
    fields: field("code-input", "input", "JP-13"),
    help: ["Type an ISO 3166-2 code such as JP-13, or a country's code. Its names, kind, level and the region it is inside are shown.", "JP-13 のような ISO 3166-2 のコード、または国のコードを入力します。名前、種類、階層、上位の区画が表示されます。"],
    exampleHelp: ["Fill the box with an example: a prefecture, a province, a state, a French department, a country of the United Kingdom, a country's code.", "入力欄に例を入れます：都道府県、州、フランスの県、イギリスの構成国、国のコード。"],
  }),
];

// The views beside "Look up", each a tab with its own address; views/<name>.js draws each into its body.
const VIEW_NAMES = ["lookup", "country", "compare", "table", "groupings", "quiz", "form", "quality"];
const tabs = `<nav class="views" aria-label="Views" data-say-label="views" data-testid="views">
        ${VIEW_NAMES.map((name) => `<a href="#/${name}" data-view-link="${name}" data-say="tab_${name}"></a>`).join("\n        ")}
      </nav>`;
const view = (name: string) => `<section class="view fam-panels" data-view="${name}" aria-labelledby="view-${name}-title" data-testid="view-${name}" hidden>
        <div class="fam-panel">
          <h2 id="view-${name}-title" data-say="title_${name}"></h2>
          <p class="blurb" data-say="blurb_${name}"></p>
          <div class="view-body" id="view-${name}"></div>
        </div>
      </section>`;

// The page is demo/index.html; each <!-- family:key --> in it is replaced by the text below.
const pageParts: Record<string, string> = {
  thumbnail: thumbnailHead(JSON.parse(readFileSync("package.json", "utf8")), { alt: ALT }),
  head: familyHead({
    id,
    title: pageTitle(FRAME_TEXTS["index.html"].en),
    description: INDEX_DESCRIPTION,
    ogTitle: "Kuni 国 — Countries, states and provinces",
    ogDescription: "Every country and its 5,050 ISO 3166-2 subdivisions, with names in English and Japanese, looked up by code or by what somebody typed. No dependencies.",
  }),
  icon: ICON,
  header: familyHeader({ id, links: [{ href: "docs/index.html", say: "pageDocs" }, { href: "api.html", say: "pageApi" }] }),
  tabs,
  lookups: panels.join("\n      "),
  views: VIEW_NAMES.filter((name) => name !== "lookup").map(view).join("\n      "),
  unreviewed: familyUnreviewed({ id }),
  uses: uses.map((line) => `<li><code>${escapeHtml(line)}</code></li>`).join("\n          "),
  footer: familyFooter({ id }),
  script: `<script>${FAMILY_SCRIPT}</script>\n    <script type="module" src="kazoku-parts.js"></script>`,
};
// The family's page frame on each page (kazoku-ui's page-frame): one line saying what the page is, with a way home, and the
// data's credit line above the footer; its words are scripts/page-frame.ts.
const FRAME_CREDITS_HTML = pageCreditsHtml(FRAME_CREDITS, { href: NOTICE });
/** A page's <!--frame:header--> and <!--frame:credits--> filled with its frame. */
const framed = (html: string, file: keyof typeof FRAME_TEXTS) =>
  html.replace("<!--frame:header-->", pageHeaderHtml(FRAME_TEXTS[file], { meta: true })).replace("<!--frame:credits-->", FRAME_CREDITS_HTML);
const page = framed(readFileSync("demo/index.html", "utf8").replace(/<!-- ?family:([A-Za-z]+) ?-->/g, (_match, key: string) => pageParts[key]), "index.html");

rmSync("site", { recursive: true, force: true });
mkdirSync("site", { recursive: true });
cpSync("demo", "site", { recursive: true });
// The page imports the ESM build only; the CommonJS files and the type declarations are left out.
cpSync("dist", "site/dist", { recursive: true, filter: (source) => !/\.(cjs|d\.ts|d\.cts)$/.test(source) });
await build({ entryPoints: ["src/grouping-days.ts"], outfile: "site/grouping-days.js", format: "esm", minify: true, logLevel: "silent" });
// Match the capital's displayed Japanese spelling to the city data before shipping just its reading.
const capitals = capitalCities().filter((city) => city.name.jaReading !== undefined);
const capitalReadings: Record<string, string | undefined> = {};
for (const one of countries()) {
  const name = one.capital?.ja;
  if (name === undefined || !/\p{Script=Han}/u.test(name)) continue;
  const city = capitals.find((city) => city.capitalOf.includes(one.alpha2) && city.name.ja === name);
  if (city !== undefined) capitalReadings[one.alpha2] = city.name.jaReading;
}
// The city data keeps Tokyo's prefecture suffix; the country data uses its short form.
const tokyo = capitals.find((city) => city.id === "Q1490" && city.name.ja === "東京都" && city.name.jaShort === "東京");
const tokyoReading = tokyo?.name.jaReading;
if (tokyoReading?.endsWith("と") && country("JP")?.capital?.ja === tokyo?.name.jaShort) {
  capitalReadings.JP = tokyoReading.slice(0, -1);
}
const regionReadings = Object.fromEntries([...groupings({ kind: "continent" }), ...groupings({ kind: "m49" })]
  .filter((group) => group.reading !== undefined).map((group) => [group.name.ja, group.reading]));
const hongKong = hongKongCities.find((city) => city.id === "Q8646" && city.name.ja === country("HK")?.shortName?.ja);
const shortCountryReadings = { HK: hongKong?.name.jaReading };
// The state-capital quiz already gets most readings from subdivision facts.
const seats: Record<string, string | undefined> = {};
for (const code of ["US", "CA", "JP", "AU"]) {
  for (const { code: subdivision, capital } of (await loadSubdivisionFacts(code)) ?? []) {
    if (capital?.ja == null || capital.reading !== undefined || !/\p{Script=Han}/u.test(capital.ja)) continue;
    const city = capitals.find((city) => city.capitalOf.includes(subdivision) && city.name.ja === capital.ja);
    if (city !== undefined) seats[`${subdivision}:${capital.ja}`] = city.name.jaReading;
  }
}
await build({
  stdin: { contents: `export { ruby } from "@johnmorrisdotca/kazoku-ui/ruby";
    export const capitalReadings = ${JSON.stringify(capitalReadings)};
    export const regionReadings = ${JSON.stringify(regionReadings)};
    export const shortCountryReadings = ${JSON.stringify(shortCountryReadings)};
    export const seatReadings = ${JSON.stringify(seats)};`, resolveDir: process.cwd() },
  outfile: "site/readings.js",
  bundle: true,
  format: "esm",
  minify: true,
  logLevel: "silent",
});
writeFileSync("site/index.html", page);
// The family's card, dark card and icon, at <site>/thumbnail.png, thumbnail-dark.png and icon.png.
publishThumbnails(".", "site");
// The family header's language picker and theme switch, as one small module for every page of the site (the demo, the builder, the API reference and the docs).
await build({
  stdin: { contents: `
    import "@johnmorrisdotca/kazoku-ui/language-picker/define";
    import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
    import "@johnmorrisdotca/kazoku-ui/menu/define";
    import "@johnmorrisdotca/kazoku-ui/page-frame/define";
    if (location.pathname.endsWith("/docs/guides/cities.html")) {
      const { ruby } = await import("./readings.js");
      for (const example of document.querySelectorAll("main strong")) {
        const pair = /^([\\p{Script=Han}]+)（([ぁ-ゖー]+)）$/u.exec(example.textContent);
        if (pair === null) continue;
        example.lang = "ja";
        example.innerHTML = ruby(pair[1], pair[2]);
      }
    }
  `, resolveDir: process.cwd() },
  outfile: "site/kazoku-parts.js",
  bundle: true,
  external: ["./readings.js"],
  format: "esm",
  minify: true,
  logLevel: "silent",
});
// kazoku-ui's embed panel, for the builder's code section only.
await build({
  stdin: { contents: 'import "@johnmorrisdotca/kazoku-ui/embed-panel/define";\n', resolveDir: process.cwd() },
  outfile: "site/kazoku-embed-panel.js",
  bundle: true,
  format: "esm",
  minify: true,
  logLevel: "silent",
});

// Chizu's map of each country alone, for the country page's outline: one small module a country, imported when it is
// wanted. Chizu is a development dependency of this repository, for the demo; the package does not depend on it.
cpSync("node_modules/@johnmorrisdotca/chizu/dist/data/countries", "site/chizu/countries", { recursive: true, filter: (source) => !/\.d\.ts$/.test(source) });

// The data-quality view's figures, read from the documents the data build writes: CLDR and Wikidata's disagreements,
// the names corrected by hand and the open questions, the facts' gaps with their reasons, the subdivision facts'
// coverage, the land borders not kept, and the bodies' cross-check.
const doc = (name: string) => readFileSync(`docs/${name}`, "utf8");
const tableRows = (text: string, after: string) => {
  const start = text.indexOf(after);
  const lines = text.slice(start).split("\n");
  const first = lines.findIndex((line) => line.startsWith("|"));
  const rows = [];
  for (const line of lines.slice(first)) {
    if (!line.startsWith("|")) break;
    rows.push(line.slice(1, -1).split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|")));
  }
  return { head: rows[0], rows: rows.slice(2) };
};
const disagreements = doc("disagreements.md");
const perCountry = [...disagreements.matchAll(/^\| ([A-Z]{2}-[A-Z0-9]+) \| (.*?) \| (.*?) \| (.*?) \|$/gm)].map(([, code, en, cldr, wikidata]) => ({ code, en, cldr, wikidata }));
const overrides = tableRows(disagreements, "## Resolved").rows.map(([code, en, cldr, wikidata, kept, why]) => ({ code, en, cldr, wikidata, kept, why }));
const facts = doc("facts.md");
const notKept = facts.slice(facts.indexOf("### Stated by Wikidata"), facts.indexOf("### Touching in Natural Earth")).split("\n").filter((line) => /–/.test(line) && !line.startsWith("#")).join(" ");
writeFileSync(
  "site/quality.json",
  JSON.stringify({
    disagreements: perCountry.filter((row) => !overrides.some((done) => done.code === row.code)),
    overrides,
    questions: [...disagreements.matchAll(/^- \*\*([A-Z]{2}-[A-Z0-9]+)\*\* (.*)$/gm)].map(([, code, text]) => `${code} ${text}`),
    factGaps: FACT_GAPS,
    subdivisionFacts: tableRows(doc("subdivision-facts.md"), "| Fact |"),
    bordersNotKept: notKept,
    bodies: tableRows(doc("groupings.md"), "| Body |"),
  }),
);
// The API reference, made from the source: every export of every entry point.
writeFileSync("site/api.css", API_CSS);
writeFileSync("site/api.html", apiPage({ id, name: "Kuni", icon: ICON }));
console.log("site/ is ready: serve it, or let the Pages workflow publish it.");

for (const file of ["builder.js", "builder.css"]) cpSync(`demo/${file}`, `site/${file}`);
cpSync("demo/embed", "site/embed", { recursive: true });
// The embed page's small credit line, in its corner, from the same words.
writeFileSync("site/embed/index.html", readFileSync("site/embed/index.html", "utf8").replace("<!--frame:credits-->", pageCreditsHtml(EMBED_CREDITS, { href: NOTICE, embed: true })));
await build({
  stdin: { contents: 'import "@johnmorrisdotca/kazoku-ui/page-frame/define";\n', resolveDir: process.cwd() },
  outfile: "site/kazoku-page-frame.js",
  bundle: true,
  format: "esm",
  minify: true,
  logLevel: "silent",
});
writeFileSync("site/family-embed-builder.js", `export const FAMILY_EMBED_BUILDER_WORDS = ${JSON.stringify(FAMILY_EMBED_BUILDER_WORDS)};\nexport ${familyEmbedBuilder.toString()};\n`);
const builderParts: Record<string, string> = {
  head: familyHead({ id, title: pageTitle(FRAME_TEXTS["builder.html"].en), description: BUILDER_DESCRIPTION }),
  builderHeader: familyHeader({ id, links: [{ href: "./", say: "toGallery" }, { href: "docs/index.html", say: "pageDocs" }, { href: "api.html", say: "pageApi" }] }),
  unreviewed: familyUnreviewed({ id }), footer: familyFooter({ id }), script: `<script>${FAMILY_SCRIPT}</script>\n    <script type="module" src="kazoku-parts.js"></script>`,
};
writeFileSync("site/builder.html", framed(readFileSync("demo/builder.html", "utf8").replace(/<!-- ?family:([A-Za-z]+) ?-->/g, (_match, key: string) => builderParts[key]), "builder.html"));
