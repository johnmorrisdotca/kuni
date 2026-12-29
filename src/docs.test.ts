// The documents and the demo, held to the source. `pnpm docs:make` runs this test to write docs/strings-ja.md.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

import { describe, expect, it } from "vitest";

import { WORDS } from "../demo/words.js";
import * as capitalsEntry from "./capitals.ts";
import * as codes from "./codes.ts";
import * as facts from "./facts.ts";
import * as groupingsEntry from "./groupings.ts";
import * as withdrawnEntry from "./withdrawn.ts";
import * as reservedEntry from "./reserved.ts";
import * as triviaEntry from "./trivia.ts";
import * as citiesEntry from "./cities.ts";
import * as placesEntry from "./places.ts";
import * as capitalCitiesEntry from "./cities/capitals.ts";
import * as cities1mEntry from "./cities/1m.ts";
import * as cities100kEntry from "./cities/100k.ts";
import * as main from "./index.ts";
import * as load from "./load.ts";
import * as subdivisionFacts from "./subdivision-facts.ts";
import * as subdivisionReformsEntry from "./subdivision-reforms.ts";
import * as subdivisions from "./subdivisions.ts";

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { name: string; version: string; exports: Record<string, unknown>; files: string[] };
const readme = readFileSync("README.md", "utf8");

describe("the README", () => {
  it("names every entry package.json exports, and no other", () => {
    const exported = Object.keys(pkg.exports).filter((key) => key !== "." && key !== "./package.json").map((key) => `${pkg.name}/${key.slice(2).replace("*", "<code>")}`);
    const documented = readme + readFileSync("docs/guides/country-resources.md", "utf8") + readFileSync("docs/guides/entry-points.md", "utf8") + readFileSync("docs/guides/api.md", "utf8");
    for (const entry of exported) expect(documented, entry).toContain(`\`${entry}\``);
    // Any other entry the README names is one country's: /subdivisions/jp, /subdivisions/us.
    const named = [...readme.matchAll(/`(@johnmorrisdotca\/kuni\/[\w<>/-]+)`/g)].map((match) => match[1]);
    for (const entry of named) if (!exported.includes(entry)) expect(entry).toMatch(/^@johnmorrisdotca\/kuni\/((subdivisions|subdivision-facts)\/[a-z]{2}|names\/<language>|subdivision-names\/<language>)$/);
  });

  it("names in the API guide's table every runtime export of every entry", () => {
    const table = readFileSync("docs/guides/api.md", "utf8");
    const rowOf = (entry: string) => table.split("\n").find((line) => line.startsWith(`| \`${entry}\``)) ?? "";
    for (const [entry, module] of [[pkg.name, main], [`${pkg.name}/codes`, codes], [`${pkg.name}/subdivisions`, subdivisions], [`${pkg.name}/subdivision-reforms`, subdivisionReformsEntry], [`${pkg.name}/reserved`, reservedEntry], [`${pkg.name}/trivia`, triviaEntry], [`${pkg.name}/load`, load], [`${pkg.name}/facts`, facts], [`${pkg.name}/subdivision-facts`, subdivisionFacts], [`${pkg.name}/groupings`, groupingsEntry], [`${pkg.name}/withdrawn`, withdrawnEntry], [`${pkg.name}/capitals`, capitalsEntry], [`${pkg.name}/cities`, citiesEntry], [`${pkg.name}/places`, placesEntry], [`${pkg.name}/cities/capitals`, capitalCitiesEntry], [`${pkg.name}/cities/1m`, cities1mEntry], [`${pkg.name}/cities/100k`, cities100kEntry]] as const) {
      const row = rowOf(entry);
      for (const name of Object.keys(module)) expect(row, `${name} is not in the API table's row for ${entry}`).toContain(`\`${name}\``);
    }
  });

  it("names in its Architecture tree every hand-written source file, and nothing that is not one", () => {
    const tree = readFileSync("docs/guides/architecture.md", "utf8");
    const named = [...tree.matchAll(/[├└]── ([\w.-]+\.ts)\b/g)].map((match) => match[1]).sort();
    const files = readdirSync("src").filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts")).sort();
    expect(named).toEqual(files);
  });

  it("pins a CDN address to this package's major version", () => {
    const major = pkg.version.split(".")[0];
    for (const pin of readme.split(`${pkg.name}@`).slice(1).map((rest) => /^\d+/.exec(rest)?.[0]).filter(Boolean)) expect(pin).toBe(major);
  });

  it("says the Japanese has not been reviewed, and links the way to correct it", () => {
    expect(readme).toContain("not yet reviewed by a native reader");
    expect(readme).toContain("issues/new?template=fix-a-translation.md");
  });

  it("gives every picture alt text and a dark twin that exists", () => {
    const pictures = [...readme.matchAll(/<img src="https:\/\/raw\.githubusercontent\.com\/johnmorrisdotca\/kuni\/main\/(docs\/images\/[\w-]+\.webp)" alt="([^"]*)"/g)];
    expect(pictures.length).toBeGreaterThan(0);
    for (const [, file, alt] of pictures) {
      expect(alt.length, file).toBeGreaterThan(40);
      expect(existsSync(file), file).toBe(true);
      expect(existsSync(file.replace("-light.", "-dark.")), file).toBe(true);
    }
  });
});

describe("the other documents", () => {
  it("lists the disputed places with Kuni's names and codes in both guides", () => {
    for (const lang of ["en", "ja"] as const) {
      const file = `docs/guides/${lang === "ja" ? "ja/" : ""}disputed-places.md`;
      expect(readme).toContain(`(${file})`);
      const guide = readFileSync(file, "utf8");
      const sections = guide.split("\n### ").slice(1);
      expect(sections).toHaveLength(7);
      for (const section of sections) {
        expect(section, file).toContain("Chizu");
        expect(section, file).toContain(lang === "en" ? "UN" : "国連");
        expect(section, file).toContain("ISO 3166");
      }
      const countryName = (code: string) => main.country(code)!.name[lang];
      const subdivisionName = (code: string) => subdivisions.subdivision(code)!.name[lang];
      const pairs = lang === "en" ? [
        `${countryName("XK")} separately as \`XK\``,
        `${countryName("EH")} separately from Morocco under the ISO 3166-1 code \`EH\``,
        `\`PS\` ${countryName("PS")}`,
        `${countryName("TW")} as \`TW\` in the country list`,
        `Among China's provinces, it lists ${subdivisionName("CN-TW")} as \`CN-TW\``,
        `\`UA-43\` is the ${subdivisionName("UA-43")}`,
        `\`UA-40\` is ${subdivisionName("UA-40")}`,
        `${subdivisionName("JP-01")} as \`JP-01\``,
        `${subdivisionName("RU-SAK")} as \`RU-SAK\``,
        `${subdivisionName("IN-JK")} (\`IN-JK\`)`,
        `${subdivisionName("IN-LA")} (\`IN-LA\`)`,
        `${subdivisionName("PK-JK")} (\`PK-JK\`)`,
        `${subdivisionName("PK-GB")} (\`PK-GB\`)`,
      ] : [
        `${countryName("XK")}を \`XK\` として`,
        `${countryName("EH")}をモロッコと分けて、ISO 3166-1 のコード \`EH\``,
        `\`PS\` の名前は${countryName("PS")}`,
        `国の一覧に \`TW\` として${countryName("TW")}を`,
        `中国の省の一覧に \`CN-TW\` として${subdivisionName("CN-TW")}を`,
        `\`UA-43\` は${subdivisionName("UA-43")}`,
        `\`UA-40\` は${subdivisionName("UA-40")}`,
        `${subdivisionName("JP-01")}を \`JP-01\``,
        `${subdivisionName("RU-SAK")}を \`RU-SAK\``,
        `${subdivisionName("IN-JK")}（\`IN-JK\`）`,
        `${subdivisionName("IN-LA")}（\`IN-LA\`）`,
        `${subdivisionName("PK-JK")}（\`PK-JK\`）`,
        `${subdivisionName("PK-GB")}（\`PK-GB\`）`,
      ];
      for (const pair of pairs) expect(guide, file).toContain(pair);
      for (const code of ["XK", "EH", "PS", "TW"]) {
        expect(guide, file).toContain(`\`${main.country(code)!.status}\``);
      }
    }
  });

  it("say the version package.json says, and keep it under Unreleased in the changelog until it is released", () => {
    expect(main.VERSION).toBe(pkg.version);
    const log = readFileSync("CHANGELOG.md", "utf8");
    expect(log).toContain("\n## [Unreleased]\n");
    expect(log).not.toMatch(/^## \d/m);
  });

  it("keep SECURITY.md and CODE_OF_CONDUCT.md equal to the family's master text, and CONTRIBUTING.md starting with it", () => {
    for (const file of ["SECURITY.md", "CODE_OF_CONDUCT.md"]) expect(readFileSync(file, "utf8"), file).toBe(readFileSync(`scripts/community/${file}`, "utf8"));
    const master = readFileSync("scripts/community/CONTRIBUTING.md", "utf8");
    expect(readFileSync("CONTRIBUTING.md", "utf8").startsWith(`${master}\n## Particular to Kuni\n`)).toBe(true);
  });

  it("have the files a visitor looks for", () => {
    for (const file of [".github/ISSUE_TEMPLATE/report-a-bug.md", ".github/ISSUE_TEMPLATE/suggest-a-feature.md", ".github/ISSUE_TEMPLATE/fix-a-translation.md", ".github/ISSUE_TEMPLATE/add-my-project.md", ".github/pull_request_template.md", "SECURITY.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "LICENSE", "NOTICE.md", "docs/PLAN.md", "docs/disagreements.md", "docs/name-rules.md", "docs/ja-gaps.md", "docs/facts.md", "docs/subdivision-facts.md", "docs/groupings.md", "docs/withdrawn.md", "docs/capitals.md", "data-sources/README.md"]) {
      expect(existsSync(file), file).toBe(true);
    }
  });

  it("name the facts snapshot that is in the tree, read from the dump", () => {
    const facts = JSON.parse(readFileSync("data-sources/wikidata-facts-2026-11-17.json", "utf8"));
    expect(facts.source).toBe("https://dumps.wikimedia.org/wikidatawiki/entities/latest-all.json.bz2");
    expect(facts.read).toBe("2026-11-17");
    for (const file of ["NOTICE.md", "docs/guides/data-and-licences.md", "docs/guides/ja/data-and-licences.md", "data-sources/README.md"]) {
      const text = readFileSync(file, "utf8");
      expect(text, file).toContain("wikidata-facts-2026-11-17.json");
      expect(text, file).not.toContain("wikidata-facts-2026-10-09.json");
    }
    expect(readme).not.toContain("wikidata-facts-2026-10-09.json");
  });

  it("carry the Unicode licence in NOTICE.md, which the package ships", () => {
    const notice = readFileSync("NOTICE.md", "utf8");
    expect(notice).toContain("UNICODE LICENSE V3");
    expect(notice).toContain("CC0");
    expect(notice).toContain("Annexare Studio");
    expect(pkg.files).toContain("NOTICE.md");
  });
});

describe("the demo's words", () => {
  it("are in both languages, the same keys in each", () => {
    expect(Object.keys(WORDS.ja).sort()).toEqual(Object.keys(WORDS.en).sort());
    for (const key of Object.keys(WORDS.ja) as (keyof typeof WORDS.ja)[]) expect(WORDS.ja[key], key).not.toBe("");
  });

  it("keep docs/strings-ja.md as the demo's words, English beside Japanese (pnpm docs:make rewrites it)", () => {
    const cell = (text: string) => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
    const lines = [
      "# Kuni's demo words, in English and Japanese",
      "",
      "Made from `demo/words.js` by `pnpm docs:make`; a test fails if the two differ, so this list is never out of date.",
      "",
      "**The Japanese has not yet been reviewed by a native reader.** If a line reads wrongly or unnaturally, please",
      "open a *Fix a translation* issue with the string's name. `{name}` and the other braces are filled in when shown.",
      "",
      "| Name | English | Japanese |",
      "| --- | --- | --- |",
    ];
    for (const key of Object.keys(WORDS.en) as (keyof typeof WORDS.en)[]) lines.push(`| \`${key}\` | ${cell(WORDS.en[key])} | ${cell(WORDS.ja[key] ?? "")} |`);
    const made = `${lines.join("\n")}\n`;
    if (process.env.UPDATE_DOCS === "1") writeFileSync("docs/strings-ja.md", made);
    expect(readFileSync("docs/strings-ja.md", "utf8")).toBe(made);
  });
});
