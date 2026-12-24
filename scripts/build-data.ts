// Builds src/data/ from the inputs in data-sources/ and node_modules/, with no network:
//
//   - Unicode CLDR 48.2 (Unicode-3.0): country names in English and Japanese with their short and variant
//     forms (cldr-localenames-full), alpha-3 and numeric codes, currencies, UN M49 regions and the
//     subdivision tree (cldr-core), and subdivision names and validity (the XML in data-sources/cldr/);
//   - Wikidata (CC0), a snapshot in data-sources/: Japanese names where CLDR has none, the kana readings of
//     Japan's prefectures and of kanji country names, calling codes, and what kind of place each is;
//   - countries-list (MIT): each country's own name, capital and languages;
//   - IANA: time zones (zone.tab) and top-level domains.
//
//   pnpm data            write src/data/, src/subdivisions/ and docs/disagreements.md
//   pnpm data:report     print the coverage and write docs/ja-gaps.md (add --accept to take the current
//                        Japanese gaps as data-sources/expected-ja-gaps.json, which the tests hold the data to)
//
// Running it twice leaves the tree as it was: nothing it writes depends on the day it runs.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { refreshDataDocs, writeDocumentedFile } from "./data-docs.ts";

import { CONTINENTS, SUBDIVISION_TYPES } from "../src/types.ts";
import type { PlaceTagId } from "../src/tags.ts";
import type { SubdivisionType } from "../src/types.ts";
import { countryTags, expandTags, subdivisionTags } from "./place-tags.ts";
import {
  CALLING_CODE_OVERRIDES,
  CITY_READING_FILLS,
  CODE_CHANGES,
  COUNTRY_ALIASES,
  EN_NAME_ACCEPTED,
  EN_NAME_OVERRIDES,
  FORMER_FROM_CODE_CHANGES,
  FORMER_NOT_KEPT,
  FORMER_SUCCESSOR_FIXES,
  JA_BRACKET_COUNTRY_NAMES,
  JA_BRACKET_WORDS,
  JA_NAME_OVERRIDES,
  JA_OPEN_QUESTIONS,
  JA_TYPE_WORDS,
  JP_TYPE_BY_SUFFIX,
  READING_FILLS,
  SHORT_NAME_FILLS,
  TLD_EXCEPTIONS,
  TYPE_NOISE,
  TYPE_RULES,
} from "./data-config.ts";
import { englishSuspects } from "./en-names.ts";
import { CAPITALS, CAPITALS_READ } from "./capitals-config.ts";
import { CAPITAL_ZONES, SPLIT_ZONES, SUBDIVISION_ZONES } from "./facts-config.ts";
import { buildFacts } from "./facts.ts";
import { parseWorldBank } from "./world-bank.ts";
import { buildStatus } from "./status.ts";
import type { StatusSnapshot } from "./status.ts";
import { buildReserved } from "./reserved.ts";
import type { RegistrySnapshot, ReservedSnapshot } from "./reserved.ts";
import { buildTrivia } from "./trivia.ts";
import type { TriviaCity, TriviaSnapshot } from "./trivia.ts";
import { URBAN_FACTS } from "./urban-facts.ts";
import { buildGroupings } from "./groupings.ts";
import { buildWithdrawn, withdrawnDoc } from "./withdrawn.ts";
import type { CodesSnapshot } from "./withdrawn.ts";
import { buildSubdivisionFacts, SUBDIVISION_CAPITALS } from "./subdivision-facts.ts";
import type { FactsSnapshot } from "./facts.ts";
import { readManifest, readSource, ROOT } from "./sources.ts";
import { buildCityFacts, CITY_ELEVATION_DROPPED, CITY_ZONES } from "./city-facts.ts";
import type { SubdivisionZone } from "./city-facts.ts";
import { buildCities, byRank } from "./cities.ts";
import { SAME_CENSUS_CONFIRMED } from "./cities-config.ts";
import { TIER_FILES, cityFiles, countryCityFiles, SPLIT_TIERS, startParts, countryNames, startLoaders, cityLoaders, cityIndex, citiesDoc, unresolvedIds, cityAliases } from "./cities-write.ts";
import type { CitiesSnapshot, MetrosSnapshot, NaturalEarthFile, PopulationsSnapshot, StatcanSnapshot, TierName, UrbanSnapshot } from "./cities.ts";
import { CITY_POPULATIONS } from "./city-populations.ts";
import { INSIDE_AREAS, INSIDE_SUBDIVISIONS, OECD_AREAS } from "./metro-links.ts";
import { hiraganaOf, readingOfName } from "../src/ja-reading.ts";

type Json = Record<string, unknown>;

interface WikidataItem {
  id: string;
  ja: string | null;
  kana: string[];
  types?: { id: string; label: string }[];
  calling?: string[];
}

interface CountryRecord {
  alpha2: string;
  alpha3: string;
  numeric: string;
  kind: "iso" | "user";
  en: string;
  ja: string;
  local: string | null;
  shortEn: string | null;
  shortJa: string | null;
  reading: string | null;
  continent: string;
  subregion: string | null;
  calling: string | null;
  currencies: string[];
  tld: string | null;
  capital: string | null;
  capitalJa: string | null;
  zones: string[];
  languages: string[];
  subdivisionType: string | null;
  aliases: string[];
  ioc: string | null;
}

interface SubdivisionRecord {
  code: string;
  country: string;
  shortCode: string;
  parent: string | null;
  level: number;
  en: string;
  ja: string | null;
  jaFrom: "cldr" | "override" | "wikidata" | null;
  // CLDR's Japanese name as it is in CLDR, before the bracket rule and any override.
  cldrJa: string | null;
  // The reason an override gives, when jaFrom is "override".
  why: string | null;
  wikidataJa: string | null;
  type: string | null;
  reading: string | null;
  // CLDR's own English names, kept as search aliases where the English name is overridden with keepCldr.
  aliases: string[];
}

if (process.argv.includes("--docs-only")) { refreshDataDocs(); process.exit(0); }

const CLDR_TAG = "release-48-2";
const NODE_MODULES = join(ROOT, "node_modules");
const OUT_DATA = join(ROOT, "src", "data");
const OUT_TABLES = join(OUT_DATA, "subdivisions");
const OUT_ENTRIES = join(ROOT, "src", "subdivisions");
const OUT_FACT_TABLES = join(OUT_DATA, "subdivision-facts");
const OUT_FACT_ENTRIES = join(ROOT, "src", "subdivision-facts");
const DOCS = join(ROOT, "docs");
const EXPECTED_GAPS = join(ROOT, "data-sources", "expected-ja-gaps.json");
const HAN = /\p{Script=Han}/u;
const JAPANESE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

const args = process.argv.slice(2);
const REPORT = args.includes("--report");
const ACCEPT = args.includes("--accept");

const readJson = (path: string): Json => JSON.parse(readFileSync(join(NODE_MODULES, path), "utf8")) as Json;
const versionOf = (name: string): string => (readJson(`${name}/package.json`) as { version: string }).version;
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const dig = (json: Json, path: string[]): Json => path.reduce((at, key) => at[key] as Json, json);

// A name as it is kept: trimmed, single-spaced, NFC, with full-width ASCII letters, digits and spaces made
// ordinary. Japanese punctuation such as ＝ and ・ is part of the name and is left as it is.
const tidy = (text: string): string =>
  text
    .normalize("NFC")
    .replace(/[\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/g, (wide) => String.fromCharCode(wide.charCodeAt(0) - 0xfee0))
    .replace(/[\u3000\s]+/g, " ")
    .trim();

// The same folding the package's lookups use (src/fold.ts), here to find duplicates and agreements.
const fold = (text: string): string =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, (mark) => (mark === "\u3099" || mark === "\u309a" ? mark : ""))
    .normalize("NFC")
    .replace(/[\u30a1-\u30f6]/g, (katakana) => String.fromCharCode(katakana.charCodeAt(0) - 0x60))
    .replace(/['\u2018\u2019`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const key = (text: string): string => fold(text).replace(/ /g, "");

const unescapeXml = (text: string): string =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

// CLDR's <subdivision type="jp13">Tokyo</subdivision> lines, by id.
const subdivisionNames = (xml: string): Map<string, string> => {
  const names = new Map<string, string>();
  for (const match of xml.matchAll(/<subdivision type="([a-z0-9]+)"[^>]*>([^<]*)<\/subdivision>/g)) {
    // CLDR marks a name it uses twice with a superscript digit ("Île-de-France²" for the region beside the
    // department); the mark tells its own lists apart and is no part of the name.
    names.set(match[1], tidy(unescapeXml(match[2]).replace(/[\u00b2\u00b3\u00b9\u2070-\u2079]+$/, "")));
  }

  return names;
};

// The ids CLDR's validity file lists as regular. "ad02~8" is ad02 to ad08: the range runs over the last
// character.
const regularIds = (xml: string): Set<string> => {
  const start = xml.indexOf("idStatus='regular'");
  const block = xml.slice(xml.indexOf(">", start) + 1, xml.indexOf("</id>", start));
  const ids = new Set<string>();
  for (const word of block.replace(/<!--[\s\S]*?-->/g, " ").split(/\s+/).filter(Boolean)) {
    const [first, last] = word.split("~");
    ids.add(first);
    if (last === undefined) continue;
    const stem = first.slice(0, -1);
    for (let code = first.charCodeAt(first.length - 1) + 1; code <= last.charCodeAt(0); code += 1) ids.add(stem + String.fromCharCode(code));
  }

  return ids;
};

// "jp13" to "JP-13".
const isoOf = (id: string): string => `${id.slice(0, 2).toUpperCase()}-${id.slice(2).toUpperCase()}`;

const sourceLine = (manifest: ReturnType<typeof readManifest>, path: string): string => {
  const entry = manifest.files.find((file) => file.path === path)!;

  return `${entry.url} (read ${entry.read})`;
};

// ----- Reading the inputs -------------------------------------------------------------------------------

const manifest = readManifest();
const cldrEn = readSource(manifest, `cldr/${CLDR_TAG}/subdivisions-en.xml`).text;
const cldrJa = readSource(manifest, `cldr/${CLDR_TAG}/subdivisions-ja.xml`).text;
const validity = readSource(manifest, `cldr/${CLDR_TAG}/validity-subdivision.xml`).text;
const zoneTab = readSource(manifest, "iana/tzdb-2026e/zone.tab").text;
const tldList = readSource(manifest, "iana/tlds-alpha-by-domain.txt");
const wikidataFile = manifest.files.find((file) => /^wikidata-\d{4}-\d{2}-\d{2}\.json$/.test(file.path));
if (wikidataFile === undefined) throw new Error("No Wikidata snapshot in data-sources/sources.json: run pnpm data:wikidata");
const wikidata = JSON.parse(readSource(manifest, wikidataFile.path).text) as {
  subdivisions: Record<string, WikidataItem[]>;
  countries: Record<string, WikidataItem[]>;
};

const territoriesEn = dig(readJson("cldr-localenames-full/main/en/territories.json"), ["main", "en", "localeDisplayNames", "territories"]) as Record<string, string>;
const territoriesJa = dig(readJson("cldr-localenames-full/main/ja/territories.json"), ["main", "ja", "localeDisplayNames", "territories"]) as Record<string, string>;
// MODULES-1858: two of CLDR's Japanese names for UN M49 areas are kuni's own choice. The seven continents are written in one style, with no 大陸 (アジア, アフリカ, ヨーロッパ, オセアニア, 南アメリカ), but CLDR
// writes North America (003) as 北アメリカ大陸; and CLDR's name for the subregion Northern America (021) is 北アメリカ, which would then be the continent's. So North America is 北アメリカ and Northern America is
// 北部アメリカ. Each entry names the CLDR name it replaces: when CLDR changes it the build stops, so that the choice is looked at again.
const AREA_JA_CHOICES: Record<string, { cldr: string; ja: string }> = {
  "003": { cldr: "北アメリカ大陸", ja: "北アメリカ" },
  "021": { cldr: "北アメリカ", ja: "北部アメリカ" },
};
for (const [area, { cldr, ja }] of Object.entries(AREA_JA_CHOICES)) {
  if (territoriesJa[area] !== cldr) throw new Error(`scripts/build-data.ts: CLDR's Japanese name of ${area} is now ${territoriesJa[area]}, not ${cldr}: look at AREA_JA_CHOICES again`);
  territoriesJa[area] = ja;
}
const codeMappings = dig(readJson("cldr-core/supplemental/codeMappings.json"), ["supplemental", "codeMappings"]) as Record<string, { _numeric?: string; _alpha3?: string }>;
const currencyData = dig(readJson("cldr-core/supplemental/currencyData.json"), ["supplemental", "currencyData", "region"]) as Record<string, Record<string, { _to?: string; _tender?: string }>[]>;
const territoryContainment = dig(readJson("cldr-core/supplemental/territoryContainment.json"), ["supplemental", "territoryContainment"]) as Record<string, { _contains: string[]; _grouping?: string }>;
const subdivisionContainment = dig(readJson("cldr-core/supplemental/subdivisionContainment.json"), ["supplemental", "subdivisionContainment"]) as Record<string, { _contains: string[] }>;
const factsFile = manifest.files.find((file) => file.path.startsWith("wikidata-facts-"));
if (factsFile === undefined) throw new Error("No Wikidata facts snapshot in data-sources/sources.json: run pnpm data:facts");
const factsSnapshot = JSON.parse(readSource(manifest, factsFile.path).text) as FactsSnapshot;
const codesFile = manifest.files.find((file) => file.path.startsWith("wikidata-codes-"));
if (codesFile === undefined) throw new Error("No Wikidata codes snapshot in data-sources/sources.json: run pnpm data:codes");
const codesSnapshot = JSON.parse(readSource(manifest, codesFile.path).text) as CodesSnapshot;
const countriesList = readJson("countries-list/countries.min.json") as Record<string, { name: string; native: string; phone: number[]; continent: string; capital: string; languages: string[] }>;

const versions = { cldrCore: versionOf("cldr-core"), cldrNames: versionOf("cldr-localenames-full"), countriesList: versionOf("countries-list"), chizu: versionOf("@johnmorrisdotca/chizu") };
const tlds = new Set(tldList.text.split("\n").filter((line) => line !== "" && !line.startsWith("#")).map((line) => line.trim().toLowerCase()));
const tldVersion = tldList.text.split("\n")[0].replace(/^#\s*/, "");

// ----- Countries ----------------------------------------------------------------------------------------

// ISO 3166-1: every two-letter CLDR territory with a numeric code below 900 (900 to 999 are user-assigned),
// and Kosovo, whose user-assigned XK is in general use.
const USER_ASSIGNED = ["XK"];
const alpha2Codes = Object.keys(territoriesEn)
  .filter((code) => /^[A-Z]{2}$/.test(code))
  .filter((code) => {
    const numeric = codeMappings[code]?._numeric;

    return numeric !== undefined && Number(numeric) < 900;
  })
  .concat(USER_ASSIGNED)
  .sort(byText);

// The subregion is the UN M49 area that holds a country directly; groupings (EU, Latin America) are not areas.
const subregionOf = new Map<string, string>();
for (const [area, { _contains, _grouping }] of Object.entries(territoryContainment)) {
  if (!/^\d{3}$/.test(area) || _grouping === "true" || area === "001") continue;
  for (const member of _contains) if (/^[A-Z]{2}$/.test(member)) subregionOf.set(member, area);
}

const zonesOf = new Map<string, string[]>();
// Each zone's principal city, from zone.tab's ISO 6709 point (+DDMM+DDDMM, seconds where given).
const zonePoints = new Map<string, { zone: string; at: [number, number]; comment: string }[]>();
const iso6709 = (text: string): [number, number] => {
  const parts = /^([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?$/.exec(text);
  if (parts === null) throw new Error(`zone.tab: no point in ${text}`);
  const [, latSign, latD, latM, latS, lonSign, lonD, lonM, lonS] = parts;
  const lat = (Number(latD) + Number(latM) / 60 + Number(latS ?? 0) / 3600) * (latSign === "-" ? -1 : 1);
  const lon = (Number(lonD) + Number(lonM) / 60 + Number(lonS ?? 0) / 3600) * (lonSign === "-" ? -1 : 1);

  return [lat, lon];
};
for (const line of zoneTab.split("\n")) {
  if (line.startsWith("#") || line.trim() === "") continue;
  const [code, at, zone, comment] = line.split("\t");
  zonesOf.set(code, [...(zonesOf.get(code) ?? []), zone]);
  zonePoints.set(code, [...(zonePoints.get(code) ?? []), { zone, at: iso6709(at), comment: comment ?? "" }]);
}
// The zone a capital keeps: CAPITAL_ZONES where set (each with its reason), else the country's one zone, else the zone
// whose principal city is nearest the capital. Every entry of CAPITAL_ZONES must be used.
const usedCapitalZones = new Set<string>();
const capitalZoneOf = (alpha2: string, capital: { lat: number; lon: number } | null): string | null => {
  if (capital === null) return null;
  const set = CAPITAL_ZONES[alpha2];
  if (set !== undefined) {
    usedCapitalZones.add(alpha2);

    return set.zone;
  }
  const list = zonePoints.get(alpha2) ?? [];
  if (list.length <= 1) return list[0]?.zone ?? null;
  const here: [number, number] = [capital.lat, capital.lon];

  return list.map((one) => ({ zone: one.zone, km: greatCircleKm(here, one.at) })).sort((a, b) => a.km - b.km)[0]!.zone;
};
const rounded4 = (value: number): number => Math.round(value * 10000) / 10000;
// The zone of each first-level subdivision of a country with several zones, as writeFacts works it out, for the cities' zones.
const subdivisionZoneMap = new Map<string, SubdivisionZone>();
// A zone's UTC offset on 15 January 2026, as Node's own time zone data gives it ("GMT-5"); null for a name it does not know.
const offsets = new Map<string, string | null>();
const offsetOf = (zone: string): string | null => {
  if (!offsets.has(zone)) {
    let offset: string | null = null;
    try {
      offset = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date(Date.UTC(2026, 0, 15, 12))).find((part) => part.type === "timeZoneName")?.value ?? null;
    } catch {
      offset = null;
    }
    offsets.set(zone, offset);
  }

  return offsets.get(zone)!;
};
const WIKIDATA_ZONES_SOURCE = (path: string): string => `Source: Wikidata (CC0), the snapshot data-sources/${path}: each subdivision's zones (P421) and their IANA ids (P6687)`;
const greatCircleKm = (a: [number, number], b: [number, number]): number => {
  const radians = Math.PI / 180;
  const half = Math.sin(((b[0] - a[0]) * radians) / 2) ** 2 + Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin(((b[1] - a[1]) * radians) / 2) ** 2;

  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(half)));
};

// Wikidata's items for a code, without those it marks as former, historical or dissolved by their type.
const currentItems = (items: WikidataItem[] | undefined): WikidataItem[] =>
  (items ?? []).filter((item) => !(item.types ?? []).some((type) => /^(former|historical)\b/i.test(type.label)));

// A calling code as the ITU writes it. Members of the North American plan share +1 and are told apart by
// area code, which Wikidata writes after it ("+1264"); the country code is +1.
const countryCode = (value: string): string => (/^\+1\d{3}$/.test(value) ? "+1" : value);

// Where Wikidata's item gives several values that differ as country codes, the first is not necessarily the
// country's (Türkiye's Q43 lists +36, Hungary's, before +90): the ITU's code is set in CALLING_CODE_OVERRIDES,
// and a country with several and no entry stops the build.
const callingOf = (alpha2: string): string | null => {
  const items = wikidata.countries[alpha2] ?? [];
  const own = items.find((item) => (item.calling ?? []).length > 0) ?? null;
  const values = (own?.calling ?? []).map((value) => countryCode(value.replace(/[\s-]/g, "")));
  const fallback = (countriesList[alpha2]?.phone ?? []).map((value) => `+${value}`);
  const override = CALLING_CODE_OVERRIDES[alpha2];
  if (override !== undefined) {
    if (![...values, ...fallback].some((value) => value.startsWith(override.calling))) {
      throw new Error(`CALLING_CODE_OVERRIDES[${alpha2}] is ${override.calling}, which none of the values Wikidata and countries-list give (${[...values, ...fallback].join(", ")}) starts with`);
    }

    return override.calling;
  }
  const distinct = [...new Set(values)];
  if (distinct.length > 1) {
    throw new Error(`${alpha2}: Wikidata gives calling codes ${distinct.join(", ")}; choose one in CALLING_CODE_OVERRIDES with the ITU as its source`);
  }
  const first = values[0] ?? fallback[0] ?? null;

  const code = first === null ? null : countryCode(first);
  if (code !== null && code.length > 4) {
    throw new Error(`${alpha2}: ${code} is longer than an ITU country code (at most three digits); set the ITU's code in CALLING_CODE_OVERRIDES`);
  }

  return code;
};

const currenciesOf = (alpha2: string): string[] =>
  (currencyData[alpha2] ?? [])
    .flatMap((entry) => Object.entries(entry))
    .filter(([, when]) => when._to === undefined && when._tender !== "false")
    .map(([currency]) => currency);

// A reading for a name written in kanji: Wikidata's kana name, when Wikidata's label is the same name and it
// gives exactly one; otherwise the hand-written fill, if there is one; otherwise none.
const readingFor = (code: string, name: string | null, items: WikidataItem[]): string | null => {
  if (name === null || !HAN.test(name)) return null;
  const same = items.filter((item) => item.ja !== null && key(item.ja) === key(name));
  const kana = [...new Set(same.flatMap((item) => item.kana.map((one) => tidy(one))))];
  if (kana.length === 1 && /^[\p{Script=Hiragana}\u30fc]+$/u.test(kana[0])) return kana[0];

  return READING_FILLS[code] ?? null;
};

// The continent, from UN M49 as CLDR gives it: the region that holds the country (Africa 002, Asia 142, Europe 150,
// Oceania 009), and for the Americas (019) South America (005) or else North America, which takes in Central
// America and the Caribbean. Antarctica, in no M49 region, is the one continent named by hand.
const M49_CONTINENT: Record<string, string> = { "002": "AF", "142": "AS", "150": "EU", "009": "OC" };
const m49Parent = new Map<string, string>();
for (const [area, { _contains }] of Object.entries(territoryContainment)) {
  if (!/^\d{3}$/.test(area) || ["001", "003", "202", "419"].includes(area)) continue;
  for (const inner of _contains) m49Parent.set(inner, area);
}
const continentOf = (alpha2: string): string | null => {
  if (alpha2 === "AQ") return "AN";
  const chain: string[] = [];
  for (let at = m49Parent.get(alpha2); at !== undefined; at = m49Parent.get(at)) chain.push(at);
  const region = chain[chain.length - 1];
  if (region === "019") return chain.includes("005") ? "SA" : "NA";

  return region === undefined ? null : (M49_CONTINENT[region] ?? null);
};

const countries: CountryRecord[] = alpha2Codes.map((alpha2) => {
  const mapping = codeMappings[alpha2] ?? {};
  const listed = countriesList[alpha2];
  if (listed === undefined) throw new Error(`countries-list has no ${alpha2}`);
  const en = tidy(territoriesEn[alpha2]);
  const ja = tidy(territoriesJa[alpha2]);
  if (!JAPANESE.test(ja)) throw new Error(`CLDR's Japanese name for ${alpha2} is ${ja}`);
  const native = tidy(listed.native);
  const shortEn = territoriesEn[`${alpha2}-alt-short`] ?? SHORT_NAME_FILLS[alpha2]?.en ?? null;
  const shortJa = territoriesJa[`${alpha2}-alt-short`] ?? SHORT_NAME_FILLS[alpha2]?.ja ?? null;
  const variants = [territoriesEn, territoriesJa].flatMap((names) =>
    Object.entries(names)
      .filter(([name]) => name.startsWith(`${alpha2}-alt-`) && !name.endsWith("-alt-short"))
      .map(([, value]) => tidy(value)),
  );
  // An alias is kept only when it adds a way in: not a name, short name or own name it already has.
  const known = new Set([en, ja, native, shortEn, shortJa].filter((name): name is string => name !== null).map(key));
  const aliases: string[] = [];
  for (const alias of [...variants, ...(COUNTRY_ALIASES[alpha2] ?? [])]) {
    if (known.has(key(alias))) continue;
    known.add(key(alias));
    aliases.push(alias);
  }
  const continent = continentOf(alpha2);
  if (continent === null || !(CONTINENTS as readonly string[]).includes(continent)) throw new Error(`${alpha2} is in no UN M49 region`);

  return {
    alpha2,
    alpha3: mapping._alpha3 ?? "",
    numeric: (mapping._numeric ?? "").padStart(3, "0"),
    kind: USER_ASSIGNED.includes(alpha2) ? "user" : "iso",
    en,
    ja,
    local: native === "" || native === en ? null : native,
    shortEn: shortEn === null ? null : tidy(shortEn),
    shortJa: shortJa === null ? null : tidy(shortJa),
    reading: readingFor(alpha2, ja, wikidata.countries[alpha2] ?? []),
    continent,
    subregion: subregionOf.get(alpha2) ?? null,
    calling: callingOf(alpha2),
    currencies: currenciesOf(alpha2),
    tld: TLD_EXCEPTIONS[alpha2] ?? (tlds.has(alpha2.toLowerCase()) ? alpha2.toLowerCase() : null),
    capital: listed.capital.trim() === "" ? null : listed.capital.trim(),
    capitalJa: null,
    zones: zonesOf.get(alpha2) ?? [],
    languages: listed.languages,
    subdivisionType: null,
    aliases,
    ioc: null,
  };
});

// The IOC codes and the withdrawn countries (scripts/withdrawn.ts), from the codes snapshot.
const withdrawn = buildWithdrawn(codesSnapshot, new Set(countries.map((country) => country.alpha2)));
for (const country of countries) country.ioc = withdrawn.ioc.get(country.alpha2) ?? null;

for (const country of countries) {
  if (!/^[A-Z]{3}$/.test(country.alpha3) || !/^\d{3}$/.test(country.numeric)) throw new Error(`${country.alpha2} has no alpha-3 or numeric code`);
}

// No two countries may answer to the same folded name.
const countryKeys = new Map<string, string>();
for (const country of countries) {
  const names = [country.en, country.ja, country.local, country.shortEn, country.shortJa, country.reading, ...country.aliases];
  for (const name of names) {
    if (name === null) continue;
    const folded = key(name);
    const other = countryKeys.get(folded);
    if (other !== undefined && other !== country.alpha2) throw new Error(`"${name}" names both ${other} and ${country.alpha2}`);
    countryKeys.set(folded, country.alpha2);
  }
}

// ----- Facts ---------------------------------------------------------------------------------------------

// The capital's Japanese name and the /facts entry's figures; scripts/facts.ts says how, scripts/facts-config.ts
// lists the exceptions. Where the facts replace countries-list's capital (it moved), the country takes the new one.
const worldBankFile = manifest.files.find((file) => file.path.startsWith("world-bank-sp-pop-totl-"));
if (worldBankFile === undefined) throw new Error("No World Bank population in data-sources/sources.json: run pnpm data:fetch world-bank");
const worldBankYear = Number(/-(\d{4})\.json$/.exec(worldBankFile.path)?.[1]);
const facts = buildFacts({
  snapshot: factsSnapshot,
  countries: countries.map((country) => ({ alpha2: country.alpha2, alpha3: country.alpha3, capital: country.capital })),
  worldBank: parseWorldBank(readSource(manifest, worldBankFile.path).text, worldBankYear),
  cldr: {
    weekData: dig(readJson("cldr-core/supplemental/weekData.json"), ["supplemental", "weekData"]),
    measurementData: dig(readJson("cldr-core/supplemental/measurementData.json"), ["supplemental", "measurementData"]),
    timeData: dig(readJson("cldr-core/supplemental/timeData.json"), ["supplemental", "timeData"]),
    territoryContainment,
  },
  chizuCountries: join(NODE_MODULES, "@johnmorrisdotca", "chizu", "dist", "data", "countries"),
});
const factsOf = new Map(facts.records.map((record) => [record.alpha2, record]));
for (const country of countries) {
  const record = factsOf.get(country.alpha2)!;
  country.capital = record.capitalEn;
  country.capitalJa = record.capitalJa;
}

// ----- Status ---------------------------------------------------------------------------------------------

// What each code is (a member of the United Nations, an observer, a territory...) and whose; scripts/status.ts says
// how, scripts/status-config.ts lists the exceptions.
const statusFile = manifest.files.find((file) => file.path.startsWith("wikidata-status-"));
if (statusFile === undefined) throw new Error("No status snapshot in data-sources/sources.json: run pnpm data:status");
const statusSnapshot = JSON.parse(readSource(manifest, statusFile.path).text) as StatusSnapshot;
const statuses = buildStatus({
  snapshot: statusSnapshot,
  countries: countries.map((country) => ({ alpha2: country.alpha2, en: country.en })),
  itemOf: facts.itemOf,
  unMembers: new Set(territoryContainment.UN._contains),
  populationOf: new Map(facts.records.map((record) => [record.alpha2, record.population])),
});

// ----- Subdivisions -------------------------------------------------------------------------------------

const namesEn = subdivisionNames(cldrEn);
const namesJa = subdivisionNames(cldrJa);
const regular = regularIds(validity);

// CLDR retires a subdivision code when the place also has a country code of its own (Puerto Rico is US-PR
// and PR), calling it "overlong". ISO 3166-2 keeps those codes, so they are kept here too, named as the
// country they are also.
const subdivisionAliases = dig(readJson("cldr-core/supplemental/aliases.json"), ["supplemental", "metadata", "alias", "subdivisionAlias"]) as Record<string, { _replacement: string; _reason: string }>;
const overlong = new Map<string, string>(
  Object.entries(subdivisionAliases)
    .filter(([, alias]) => alias._reason === "overlong" && /^[A-Z]{2}$/.test(alias._replacement))
    .map(([id, alias]) => [id, alias._replacement]),
);

// The type of a place from Wikidata's classes for it: the head of each class label, noise left out, then
// the first rule that matches any of them.
const typeFromWikidata = (items: WikidataItem[]): string | null => {
  const heads = items
    .flatMap((item) => item.types ?? [])
    .map((type) => type.label.toLowerCase())
    .filter((label) => !TYPE_NOISE.test(label))
    .map((label) => label.replace(/ (of|in) .*$/, ""));
  for (const [rule, type] of TYPE_RULES) if (heads.some((head) => rule.test(head))) return type;

  return null;
};

// A trailing bracket on a CLDR Japanese name, "セント・ポール (ドミニカ国)" or "バリンゴ (カウンティ)", tells two
// places of one name apart; in the data of a single country it is noise. It is taken off when what it holds is a
// country's Japanese name, a direction or a generic kind word (the lists are in scripts/data-config.ts), and left
// in place, to be caught by the tests, when it is anything else.
const BRACKET = /^(.*\S)\s*[(（]([^()（）]+)[)）]$/;
const bracketCountries = new Set([
  ...countries.flatMap((country) => [country.ja, country.shortJa]).filter((name): name is string => name !== null),
  ...JA_BRACKET_COUNTRY_NAMES,
].map(tidy));
const bracketWords = new Set(JA_BRACKET_WORDS.map(tidy));
const stripBracket = (name: string): string => {
  const found = BRACKET.exec(name);
  if (found === null) return name;
  const inside = tidy(found[2]);

  return bracketCountries.has(inside) || bracketWords.has(inside) ? tidy(found[1]) : name;
};

const subdivisions: SubdivisionRecord[] = [];
const notReached: string[] = [];
const noEnglish: string[] = [];
const reached = new Set<string>();
const usedOverrides = new Set<string>();
const usedEnOverrides = new Set<string>();

const walk = (country: string, ids: string[], parent: string | null, level: number): void => {
  for (const id of ids) {
    const children = subdivisionContainment[id]?._contains ?? [];
    if (!regular.has(id) && !overlong.has(id)) {
      // A grouping CLDR keeps but ISO does not list: its children belong to the level it would have had.
      walk(country, children, parent, level);
      continue;
    }
    reached.add(id);
    const code = isoOf(id);
    // A code ISO has withdrawn since CLDR's release is left out (CODE_CHANGES in scripts/data-config.ts).
    if (code in CODE_CHANGES.removed) continue;
    const territory = overlong.get(id);
    const cldrEn = namesEn.get(id) ?? (territory === undefined ? undefined : tidy(territoriesEn[territory]));
    const enOverride = EN_NAME_OVERRIDES[code];
    if (enOverride !== undefined) usedEnOverrides.add(code);
    const en = enOverride?.en ?? cldrEn;
    if (en === undefined || en === "") {
      noEnglish.push(code);
      continue;
    }
    const items = currentItems(wikidata.subdivisions[code]);
    const cldrJaRaw = namesJa.get(id) ?? (territory === undefined ? null : tidy(territoriesJa[territory]));
    const cldrJaName = cldrJaRaw === null ? null : stripBracket(cldrJaRaw);
    const override = JA_NAME_OVERRIDES[code];
    if (override !== undefined) usedOverrides.add(code);
    // Wikidata's Japanese label, only when the items agree on it and it is written in Japanese: a Latin
    // label or one with a disambiguation in brackets is not a name.
    const labels = [...new Set(items.map((item) => item.ja).filter((label): label is string => label !== null).map(tidy))];
    const wikidataJa = labels.length === 1 && JAPANESE.test(labels[0]) && !/[()（）]/.test(labels[0]) ? labels[0] : null;
    const ja = override?.ja ?? cldrJaName ?? wikidataJa;
    let type = typeFromWikidata(items);
    if (country === "JP" && ja !== null) type = JP_TYPE_BY_SUFFIX[ja.slice(-1)] ?? null;
    if (type !== null && !(SUBDIVISION_TYPES as readonly string[]).includes(type)) throw new Error(`${code}: unknown type ${type}`);
    subdivisions.push({
      code,
      country,
      shortCode: code.slice(3),
      parent: parent === null ? null : isoOf(parent),
      level,
      en,
      ja,
      jaFrom: override !== undefined ? "override" : cldrJaName !== null ? "cldr" : wikidataJa !== null ? "wikidata" : null,
      cldrJa: cldrJaRaw,
      why: override?.why ?? null,
      wikidataJa,
      type,
      reading: country === "JP" ? readingFor(code, ja, items) : null,
      aliases: enOverride?.keepCldr === true && cldrEn !== undefined && cldrEn !== en ? [cldrEn] : [],
    });
    if (level >= 3 && children.length > 0) throw new Error(`${code} has subdivisions below level 3`);
    walk(country, children, id, level + 1);
  }
};

// A code ISO has added since CLDR's release, at the first level: its English name from CODE_CHANGES, its Japanese
// name and kind from Wikidata by the same rules as any code CLDR has no Japanese name for.
const addCode = (code: string, en: string): void => {
  const country = code.slice(0, 2);
  const items = currentItems(wikidata.subdivisions[code]);
  const labels = [...new Set(items.map((item) => item.ja).filter((label): label is string => label !== null).map(tidy))];
  const wikidataJa = labels.length === 1 && JAPANESE.test(labels[0]) && !/[()（）]/.test(labels[0]) ? labels[0] : null;
  const override = JA_NAME_OVERRIDES[code];
  if (override !== undefined) usedOverrides.add(code);
  const type = typeFromWikidata(items);
  if (type !== null && !(SUBDIVISION_TYPES as readonly string[]).includes(type)) throw new Error(`${code}: unknown type ${type}`);
  subdivisions.push({
    code,
    country,
    shortCode: code.slice(3),
    parent: null,
    level: 1,
    en,
    ja: override?.ja ?? wikidataJa,
    jaFrom: override !== undefined ? "override" : wikidataJa !== null ? "wikidata" : null,
    cldrJa: null,
    why: override?.why ?? null,
    wikidataJa,
    type,
    reading: null,
    aliases: [],
  });
};

for (const country of countries) {
  const top = subdivisionContainment[country.alpha2]?._contains ?? [];
  walk(country.alpha2, top, null, 1);
}
for (const [code, { en }] of Object.entries(CODE_CHANGES.added)) {
  if (subdivisions.some((record) => record.code === code)) throw new Error(`CODE_CHANGES adds ${code}, which CLDR already has`);
  addCode(code, en);
}
for (const code of Object.keys(CODE_CHANGES.removed)) if (!reached.has(code.replace("-", "").toLowerCase())) throw new Error(`CODE_CHANGES removes ${code}, which CLDR does not have`);
// The codes CLDR has retired for a subdivision that is still there under another code, or in several (France's
// regions before 2016, Poland's voivodeships before ISO 3166-2:PL was renumbered, the cantons of Luxembourg).
// CLDR writes them as aliases in lowercase with no hyphen: "no23" becomes "no50", "lud" becomes "lucl ludi lurd
// luvd luwi". Only the "deprecated" ones are kept. An "overlong" alias is the other way about: CLDR retires the
// long code (US-PR) for a country code (PR), and kuni keeps the long code as a subdivision, so it is not retired.
// Every successor has to be a subdivision in the data, and no retired code may also be a current one.
const FORMER_REASON = "deprecated";
const formerOf = new Map<string, string[]>();
const formerNamesOf = new Map<string, string[]>();
const cldrSuccessors = new Map<string, string[]>();
const formerKept = { aliases: 0, pairs: 0 };
{
  const current = new Set(subdivisions.map((record) => record.code));
  const usedNotKept = new Set<string>();
  const usedFixes = new Set<string>();
  for (const [id, alias] of Object.entries(subdivisionAliases)) {
    if (alias._reason !== FORMER_REASON) continue;
    const former = isoOf(id);
    if (current.has(former)) throw new Error(`CLDR retires ${former}, which is a subdivision here`);
    const successors = alias._replacement.split(" ").map((replacement) => {
      const written = /^[A-Z]{2}$/.test(replacement) ? `${former.slice(0, 2)}-${replacement}` : isoOf(replacement);
      const fixed = FORMER_SUCCESSOR_FIXES[former]?.[written];
      if (fixed !== undefined) usedFixes.add(`${former} ${written}`);

      return fixed ?? written;
    });
    if (successors.includes(former)) throw new Error(`CLDR retires ${former} for itself`);
    if (former in FORMER_NOT_KEPT) {
      usedNotKept.add(former);
      if (successors.some((successor) => current.has(successor))) throw new Error(`FORMER_NOT_KEPT leaves out ${former}, whose successor is a subdivision here`);
      continue;
    }
    const missing = successors.filter((successor) => !current.has(successor));
    if (missing.length > 0) throw new Error(`CLDR retires ${former} for ${missing.join(", ")}, which is not a subdivision here: fix it or leave it out in FORMER_SUCCESSOR_FIXES or FORMER_NOT_KEPT (scripts/data-config.ts)`);
    for (const successor of successors) formerOf.set(successor, [...(formerOf.get(successor) ?? []), former]);
    cldrSuccessors.set(former, successors);
    formerKept.aliases += 1;
    formerKept.pairs += successors.length;
  }
  // Norway's counties divided again (CODE_CHANGES), by hand. The old name is what CODE_CHANGES calls the county, and the names CLDR
  // still has for the code, in English and Japanese; all of them are search names of each successor.
  for (const [former, successors] of Object.entries(FORMER_FROM_CODE_CHANGES)) {
    const text = CODE_CHANGES.removed[former];
    if (text === undefined) throw new Error(`FORMER_FROM_CODE_CHANGES: ${former} is not a row of CODE_CHANGES.removed`);
    const fromCldr = cldrSuccessors.get(former);
    if (fromCldr !== undefined && [...fromCldr].sort().join() !== [...successors].sort().join()) throw new Error(`CLDR and CODE_CHANGES disagree on ${former}: ${fromCldr.join(" ")} and ${successors.join(" ")}`);
    const oldName = /^(.+?) was divided/.exec(text)?.[1];
    if (oldName === undefined) throw new Error(`FORMER_FROM_CODE_CHANGES: the row of ${former} does not say which county was divided`);
    const id = former.replace("-", "").toLowerCase();
    const names = [...new Set([oldName, namesEn.get(id), namesJa.get(id)].filter((name): name is string => name !== undefined))];
    if (names.some((name) => name.includes(";"))) throw new Error(`FORMER_FROM_CODE_CHANGES: a name of ${former} has a semicolon`);
    for (const successor of successors) {
      if (!text.includes(successor)) throw new Error(`FORMER_FROM_CODE_CHANGES: the row of ${former} does not name ${successor}`);
      if (!(successor in CODE_CHANGES.added) || !CODE_CHANGES.added[successor].why.includes(oldName)) throw new Error(`FORMER_FROM_CODE_CHANGES: ${successor} is not a row of CODE_CHANGES.added for ${oldName}`);
      if (!current.has(successor)) throw new Error(`FORMER_FROM_CODE_CHANGES: ${former} to ${successor}, which is not a subdivision here`);
      if (fromCldr === undefined) formerOf.set(successor, [...(formerOf.get(successor) ?? []), former]);
      formerNamesOf.set(successor, [...new Set([...(formerNamesOf.get(successor) ?? []), ...names])]);
      if (fromCldr === undefined) formerKept.pairs += 1;
    }
    if (fromCldr === undefined) formerKept.aliases += 1;
  }
  const unusedNotKept = Object.keys(FORMER_NOT_KEPT).filter((code) => !usedNotKept.has(code));
  if (unusedNotKept.length > 0) throw new Error(`FORMER_NOT_KEPT names no retired code: ${unusedNotKept.join(", ")}`);
  const unusedFixes = Object.entries(FORMER_SUCCESSOR_FIXES).flatMap(([former, fixes]) => Object.keys(fixes).map((written) => `${former} ${written}`)).filter((key) => !usedFixes.has(key));
  if (unusedFixes.length > 0) throw new Error(`FORMER_SUCCESSOR_FIXES names no successor: ${unusedFixes.join(", ")}`);
  console.log(`Retired subdivision codes: ${formerKept.aliases} kept (${formerKept.pairs} successor pairs), ${Object.keys(FORMER_NOT_KEPT).length} left out.`);
}
const unusedEn = Object.keys(EN_NAME_OVERRIDES).filter((code) => !usedEnOverrides.has(code));
if (unusedEn.length > 0) throw new Error(`EN_NAME_OVERRIDES names no subdivision: ${unusedEn.join(", ")}`);
for (const id of regular) if (!reached.has(id)) notReached.push(isoOf(id));
const unmatched = Object.keys(JA_NAME_OVERRIDES).filter((code) => !usedOverrides.has(code));
if (unmatched.length > 0) throw new Error(`JA_NAME_OVERRIDES names no subdivision: ${unmatched.join(", ")}`);
if (noEnglish.length > 0) throw new Error(`No English name in CLDR for ${noEnglish.join(", ")}`);
subdivisions.sort((a, b) => byText(a.code, b.code));

// Every English name a check in scripts/en-names.ts points at (cut short, an adjective, marks stripped, swapped
// with a neighbour's) must be put right in EN_NAME_OVERRIDES or kept on purpose in EN_NAME_ACCEPTED.
const englishLabels = (factsSnapshot.answers as unknown as Record<string, Record<string, unknown[][]>>).subdivisionLabels;
const suspects = englishSuspects(
  subdivisions.map((record) => ({ code: record.code, country: record.country, en: record.en })),
  (code) => {
    const ids = currentItems(wikidata.subdivisions[code]).map((item) => item.id);
    const labels = [...new Set((englishLabels[code] ?? []).filter((row) => ids.includes(row[0] as string)).map((row) => row[1] as string))];

    return labels.length === 1 ? labels[0] : null;
  },
  (code) => {
    const current = currentItems(wikidata.subdivisions[code]).map((item) => item.id);

    return (englishLabels[code] ?? []).filter((row) => !current.includes(row[0] as string)).map((row) => row[1] as string);
  },
);
const undecided = suspects.filter((one) => !(one.code in EN_NAME_ACCEPTED));
if (undecided.length > 0) throw new Error(`English names to decide (EN_NAME_OVERRIDES or EN_NAME_ACCEPTED):\n  ${undecided.map((one) => `${one.code} ${one.pattern}: ${one.en} / Wikidata ${one.wikidata}`).join("\n  ")}`);
const staleAccepted = Object.keys(EN_NAME_ACCEPTED).filter((code) => !suspects.some((one) => one.code === code));
if (staleAccepted.length > 0) throw new Error(`EN_NAME_ACCEPTED names a code no check points at: ${staleAccepted.join(", ")}`);

// The facts about each subdivision (scripts/subdivision-facts.ts), from the same current Wikidata items as its names.
const subdivisionFacts = buildSubdivisionFacts(
  factsSnapshot.answers as unknown as Record<string, Record<string, unknown[][]>>,
  subdivisions.map((record) => ({ code: record.code, items: currentItems(wikidata.subdivisions[record.code]).map((item) => item.id) })),
);

const byCountry = new Map<string, SubdivisionRecord[]>();
for (const subdivision of subdivisions) byCountry.set(subdivision.country, [...(byCountry.get(subdivision.country) ?? []), subdivision]);

// The Japanese word for each (country, type): the one every name of that kind ends in, or null.
const typeWordJa = (records: SubdivisionRecord[]): string | null => {
  const names = records.map((record) => record.ja);
  if (names.some((name) => name === null)) return null;
  const word = JA_TYPE_WORDS.find((ending) => names.every((name) => name!.endsWith(ending) && name!.length > ending.length));

  return word ?? null;
};

for (const country of countries) {
  const firsts = (byCountry.get(country.alpha2) ?? []).filter((record) => record.level === 1 && record.type !== null);
  const counts = new Map<string, number>();
  for (const record of firsts) counts.set(record.type!, (counts.get(record.type!) ?? 0) + 1);
  const most = [...counts.entries()].sort((a, b) => b[1] - a[1] || byText(a[0], b[0]))[0];
  country.subdivisionType = most === undefined ? null : most[0];
}

// ----- Writing ------------------------------------------------------------------------------------------

const header = (what: string, sources: string[]): string =>
  [
    "// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.",
    `// ${what}`,
    ...sources.map((source) => `// Source: ${source}`),
    "",
    "",
  ].join("\n");

const CLDR_SOURCE = `Unicode CLDR ${versions.cldrNames} (Unicode-3.0), cldr-localenames-full and cldr-core ${versions.cldrCore} on npm`;
const CLDR_XML_SOURCE = `Unicode CLDR ${versions.cldrNames} (Unicode-3.0), ${sourceLine(manifest, `cldr/${CLDR_TAG}/subdivisions-en.xml`)} and ja.xml`;
const WIKIDATA_SOURCE = `Wikidata (CC0), the snapshot data-sources/${wikidataFile.path}`;
const LIST_SOURCE = `countries-list ${versions.countriesList} (MIT), https://github.com/annexare/Countries`;
const IANA_SOURCE = `IANA tzdb 2026e zone.tab (public domain) and the TLD list, ${tldVersion}`;

const literal = (value: unknown): string => JSON.stringify(value);
const joined = (list: string[], separator: string): string | null => (list.length === 0 ? null : list.join(separator));

const countryRow = (country: CountryRecord): string => {
  const row: unknown[] = [
    country.alpha2,
    country.alpha3,
    country.numeric,
    country.en,
    country.ja,
    country.local,
    country.shortEn,
    country.shortJa,
    country.reading,
    country.continent,
    country.subregion,
    country.calling,
    joined(country.currencies, " "),
    country.tld,
    country.capital,
    country.capitalJa,
    joined(country.zones, " "),
    joined(country.languages, " "),
    country.subdivisionType,
    joined(country.aliases, "|"),
    country.ioc,
  ];
  if (country.kind === "user") row.push("user");

  return `  ${literal(row)},`;
};

// The continents and subregions by their M49 code, in both languages, for continentName and subregionName.
const CONTINENT_AREAS: Record<string, string> = { AF: "002", AN: "AQ", AS: "142", EU: "150", NA: "003", OC: "009", SA: "005" };
const subregions = [...new Set(countries.map((country) => country.subregion).filter((area): area is string => area !== null))].sort(byText);
const regionNames = (area: string): [string, string] => [tidy(territoriesEn[area]), tidy(territoriesJa[area])];
// Each continent's Japanese name in hiragana, for sorting in Japanese order: a name in kana is its own reading; the ones
// with kanji are read here, each against the name it reads, so a new CLDR name stops the build rather than keep a stale one.
const CONTINENT_KANJI_READINGS: Record<string, string> = { 南極: "なんきょく", 北アメリカ: "きたあめりか", 南アメリカ: "みなみあめりか" };
const continentReading = (continent: string): string => {
  const ja = regionNames(CONTINENT_AREAS[continent]!)[1];
  const reading = CONTINENT_KANJI_READINGS[ja] ?? hiraganaOf(ja);
  if (reading === null || reading === undefined) throw new Error(`The continent ${continent}'s Japanese name ${ja} has no reading: add it to CONTINENT_KANJI_READINGS.`);

  return reading;
};

// The statuses as src/rows.ts reads them: the types once each, in the order they are first met, and a line for each
// code that is not a member of the United Nations.
const STATUS_LETTERS = { "un-observer": "o", territory: "t", "special-region": "s", disputed: "d", uninhabited: "u" } as const;
const statusTypes: [string, string | null][] = [];
const statusRows = statuses.records.flatMap((record) => {
  if (record.status === "un-member") return [];
  let type = "";
  if (record.type !== null) {
    const { en, ja } = record.type;
    let index = statusTypes.findIndex((one) => one[0] === en && one[1] === ja);
    if (index === -1) index = statusTypes.push([en, ja]) - 1;
    type = String(index);
  }

  return [[record.alpha2, STATUS_LETTERS[record.status], record.sovereign ?? "", type].join("|").replace(/\|+$/, "")];
});

// Shared tag lists keep the catalogue compact, including the separately loaded city and subdivision entries.
const writePlaceTags = (): void => {
  const countryGroups = new Map<string, { tags: PlaceTagId[]; codes: string[] }>();
  for (const country of statuses.records) {
    const tags = countryTags(country, statusSnapshot, facts.itemOf.get(country.alpha2));
    const key = tags.join(" ");
    const group = countryGroups.get(key) ?? { tags, codes: [] };
    group.codes.push(country.alpha2);
    countryGroups.set(key, group);
  }

  const frozenTags = (tags: PlaceTagId[]) => `/* @__PURE__ */ Object.freeze(${literal(tags)} as const)`;
  const tagList = (...ids: PlaceTagId[]) => frozenTags(expandTags(...ids));
  const subdivisionTagIds = [...new Set(SUBDIVISION_TYPES.flatMap(subdivisionTags))].sort();
  writeDocumentedFile(
    join(OUT_DATA, "place-tags.data.ts"),
    header("Place tags, grouped by the source kinds used by each catalogue.", [
      `Wikidata (CC0), the snapshot data-sources/${statusFile.path}: countries' instance-of classes`,
      "scripts/facts-config.ts: the reviewed reasons for missing land borders",
      "scripts/place-tags.ts: the mapping from source kinds to search tags",
    ]) +
      `const COUNTRY_TAG_GROUPS = [\n${[...countryGroups.values()].map(({ tags, codes }) => `  [${literal(codes.join(" "))}, ${frozenTags(tags)}],`).join("\n")}\n] as const;\n\n` +
      `const CITY_TAGS = [${[tagList("city"), tagList("national-capital"), tagList("regional-capital"), tagList("city")].join(", ")}] as const;\n` +
      `const GROUPING_TAGS = { geographic: ${tagList("grouping", "region")}, membership: ${tagList("international-grouping")}, informal: ${tagList("grouping")} };\n` +
      `const RESERVED_TAGS = { territory: ${tagList("reserved-place", "territory")}, uninhabited: ${tagList("reserved-place", "uninhabited-place")}, disputed: ${tagList("reserved-place")} };\n` +
      `const SUBDIVISION_TAG_IDS = ${frozenTags(subdivisionTagIds)};\n` +
      `const SUBDIVISION_TAGS = ${tagList("subdivision")};\n` +
      `const WITHDRAWN_TAGS = ${tagList("former-country")};\n\n` +
      "export { CITY_TAGS, COUNTRY_TAG_GROUPS, GROUPING_TAGS, RESERVED_TAGS, SUBDIVISION_TAG_IDS, SUBDIVISION_TAGS, WITHDRAWN_TAGS };\n",
  );
};

const writeCountries = (): void => {
  const codes = countries.map((country) => country.alpha2);
  writeDocumentedFile(
    join(OUT_DATA, "codes.data.ts"),
    header(`The ${codes.length} country codes: ISO 3166-1 alpha-2, and XK for Kosovo.`, [CLDR_SOURCE]) +
      "/**\n * The 250 country codes: the 249 ISO 3166-1 alpha-2 codes and XK for Kosovo, in alphabetical order.\n *\n * @example\n * ```ts\n * import { COUNTRY_CODES } from \"@johnmorrisdotca/kuni/codes\";\n *\n * COUNTRY_CODES.length;   // 250\n * COUNTRY_CODES[0];       // \"AD\"\n * ```\n */\n" +
      `const COUNTRY_CODES = [\n${codes.map((code, index) => `${index % 16 === 0 ? "  " : " "}${literal(code)},${index % 16 === 15 || index === codes.length - 1 ? "\n" : ""}`).join("")}] as const;\n\n` +
      "/** One of the 250 country codes, as a type: \"JP\" | \"US\" | ... */\ntype CountryCode = (typeof COUNTRY_CODES)[number];\n\n" +
      "export { COUNTRY_CODES };\nexport type { CountryCode };\n",
  );
  writeDocumentedFile(
    join(OUT_DATA, "countries.data.ts"),
    header(`Every country (${countries.length}), one row each; src/rows.ts says what the columns are.`, [
      `${CLDR_SOURCE}: names, short names, variants, codes, currencies, regions`,
      `${WIKIDATA_SOURCE}: calling codes, readings`,
      `Wikidata (CC0), the snapshot data-sources/${codesFile.path}: IOC codes`,
      `${LIST_SOURCE}: own names, capitals, languages`,
      `${CLDR_SOURCE}: continents, from UN M49`,
      `Wikidata (CC0), the snapshot data-sources/${factsFile.path}: capitals' Japanese names`,
      IANA_SOURCE,
      `${CLDR_SOURCE} (the UN's members), the United Nations' list of non-member observer states and Wikidata (CC0), the snapshot data-sources/${statusFile.path}: statuses, sovereigns, types (docs/status.md)`,
    ]) +
      'import type { CountryRow } from "../rows";\n\n' +
      `const COUNTRY_ROWS: readonly CountryRow[] = [\n${countries.map(countryRow).join("\n")}\n];\n\n` +
      "// The continents (by their two letters) and the UN M49 subregions (by number), named in English and Japanese.\n" +
      `const CONTINENT_NAMES: Readonly<Record<string, readonly [string, string]>> = {\n${Object.entries(CONTINENT_AREAS)
        .map(([continent, area]) => `  ${continent}: ${literal(regionNames(area))},`)
        .join("\n")}\n};\n\n` +
      "// Each continent's Japanese name in hiragana, for sorting in Japanese order.\n" +
      `const CONTINENT_READINGS: Readonly<Record<string, string>> = {\n${Object.keys(CONTINENT_AREAS)
        .map((continent) => `  ${continent}: ${literal(continentReading(continent))},`)
        .join("\n")}\n};\n\n` +
      `const SUBREGION_NAMES: Readonly<Record<string, readonly [string, string]>> = {\n${subregions.map((area) => `  ${literal(area)}: ${literal(regionNames(area))},`).join("\n")}\n};\n\n` +
      "// What each code that is not a member of the United Nations is, a line each: alpha2|status|sovereign|type, where\n" +
      "// status is a letter (o an observer, t a territory, s a special region, d disputed, u uninhabited), sovereign an\n" +
      "// alpha-2 code and type an index into STATUS_TYPES; an absent value is empty. src/rows.ts reads them.\n" +
      `const STATUS_ROWS = ${literal(statusRows.join("\n"))};\n\n` +
      "// The types, each in English and Japanese (null where Wikidata has no Japanese label for the class).\n" +
      `const STATUS_TYPES: readonly (readonly [string, string | null])[] = [\n${statusTypes.map((type) => `  ${literal(type)},`).join("\n")}\n];\n\n` +
      "export { CONTINENT_NAMES, CONTINENT_READINGS, COUNTRY_ROWS, STATUS_ROWS, STATUS_TYPES, SUBREGION_NAMES };\n",
  );
  writeDocumentedFile(join(DOCS, "status.md"), statuses.doc.join("\n"));
};

// The /facts entry's table: one row a country, and the record of what was decided (docs/facts.md).
// Row: [alpha2, population, populationYear, areaKm2, areaYear, areaOf, lat, lon, capitalLat, capitalLon, borders,
// drivingSide, conventions]. borders is one string of codes with spaces between; drivingSide "L" or "R";
// conventions lists, with spaces between, only the CLDR values that are not the world's default (mon, metric, A4,
// h23), so that most countries write null there. areaOf is "L" for a figure for the land alone, null for the whole.
const FACTS_SOURCE = `Wikidata (CC0), the snapshot data-sources/${factsFile.path}`;
const DEFAULT_CONVENTIONS = new Set(["mon", "metric", "A4", "h23"]);
const writeFacts = (): void => {
  const rows = facts.records.map((record) => {
    const conventions = [record.weekStart, record.measurement, record.paper, record.hourCycle].filter((value) => !DEFAULT_CONVENTIONS.has(value));
    const row: unknown[] = [
      record.alpha2,
      record.population,
      record.populationSource === "World Bank SP.POP.TOTL" ? 0 : record.populationYear,
      record.area,
      record.areaYear,
      record.areaPart === "land" ? "L" : null,
      record.point?.[0] ?? null,
      record.point?.[1] ?? null,
      record.capitalPoint?.[0] ?? null,
      record.capitalPoint?.[1] ?? null,
      joined(record.borders, " "),
      record.drivingSide === null ? null : record.drivingSide === "left" ? "L" : "R",
      joined(conventions, " "),
      capitalZoneOf(record.alpha2, record.capitalPoint === null ? null : { lat: record.capitalPoint[0], lon: record.capitalPoint[1] }),
    ];
    while (row.length > 1 && row[row.length - 1] === null) row.pop();

    return `  ${literal(row)},`;
  });
  writeDocumentedFile(
    join(OUT_DATA, "facts.data.ts"),
    header(`The facts about every country (${facts.records.length}), one row each; src/facts.ts says what the columns are.`, [
      `World Bank SP.POP.TOTL ${worldBankYear} (CC BY 4.0), data-sources/${worldBankFile.path}: population; Wikidata's where it has none`,
      `${FACTS_SOURCE}: area, coordinates, capitals' coordinates, driving side, borders`,
      `Natural Earth 5.1.2 admin-0 1:50m (public domain), as drawn by @johnmorrisdotca/chizu ${versions.chizu} (MIT): land borders confirmed`,
      `${CLDR_SOURCE}: first day of the week, measurement system, paper size, clock`,
    ]) +
      'import type { FactsRow } from "../rows";\n\n' +
      `/**\n * The day the Wikidata snapshot was read: every figure in /facts but the populations (the World Bank's) is as Wikidata gave it on this day.\n *\n * @example\n * \`\`\`ts\n * import { FACTS_READ, facts } from "@johnmorrisdotca/kuni/facts";\n *\n * console.log(\`\${facts("JP")?.population} people in \${facts("JP")?.populationYear}, as Wikidata gave it on \${FACTS_READ}\`);\n * \`\`\`\n */\nconst FACTS_READ = ${literal(factsFile.read)};\n\n` +
      `/** The year of every population that is the World Bank's, written 0 in the row; a row with another year has Wikidata's. */\nconst POPULATION_YEAR = ${worldBankYear};\n\n` +
      `const FACT_ROWS: readonly FactsRow[] = [\n${rows.join("\n")}\n];\n\n` +
      "export { FACT_ROWS, FACTS_READ, POPULATION_YEAR };\n",
  );
  const unusedZones = Object.keys(CAPITAL_ZONES).filter((code) => !usedCapitalZones.has(code));
  if (unusedZones.length > 0) throw new Error(`CAPITAL_ZONES names a country with no capital: ${unusedZones.join(", ")}`);
  const zoneDoc = [
    "",
    "## The capital's time zone",
    "",
    `\`capitalZone\` is the IANA zone the capital keeps, from IANA tzdb's zone.tab (public domain): a country's one zone, or, where it has several, the zone whose principal city is nearest the capital, checked by hand for each such country. These are set by name instead (\`CAPITAL_ZONES\` in scripts/facts-config.ts):`,
    "",
    "| Country | Zone | Why |",
    "|---|---|---|",
    ...Object.entries(CAPITAL_ZONES).map(([code, { zone, why }]) => `| ${code} | ${zone} | ${why} |`),
  ];
  writeDocumentedFile(join(DOCS, "facts.md"), [...facts.doc, ...zoneDoc].join("\n"));
  // The zone of each first-level subdivision of a country with several zones, for timeZoneAt and subdivisionTimeZone:
  // [code, zone, estimated (0: Wikidata names it alone, or a territory's own, and the subdivision is not split; 1: kuni
  // chose it), capital lat, lon, middle lat, lon (null where there is no point)].
  const zonesFile = manifest.files.find((file) => file.path.startsWith("wikidata-zones-"));
  if (zonesFile === undefined) throw new Error("No zones snapshot in data-sources/sources.json: run node scripts/fetch-zones.ts");
  const wikidataZones = new Map((JSON.parse(readSource(manifest, zonesFile.path).text) as { zones: [string, string[]][] }).zones);
  const subdivisionZoneRows: string[] = [];
  const zoneCounts = { named: 0, chosen: 0, main: 0, byName: 0, territory: 0 };
  const usedSubdivisionZones = new Set<string>();
  const usedSplits = new Set<string>();
  // A country's main zones: those zone.tab says cover "most" of a place, or a plain region with no carve-out ("Pacific",
  // "Central Mexico"); not "Eastern - KY (Wayne)" or "Mountain - ID (south), OR (east)".
  for (const record of subdivisions.filter((one) => one.level === 1).sort((a, b) => byText(a.code, b.code))) {
    const own = zonePoints.get(record.country) ?? [];
    if (new Set(own.map((one) => one.zone)).size < 2) continue;
    // Measured from its capital, else from its own point (a city that is a subdivision, Moscow, has no capital of its own).
    const capital = subdivisionFacts.records.get(record.code)?.capitalPoint ?? subdivisionFacts.records.get(record.code)?.point ?? null;
    // The subdivision's own point too (its middle, by Wikidata), for timeZoneAt: Las Vegas is nearer Nevada's middle than
    // Arizona's capital, though Phoenix is nearer than Carson City.
    const middle = subdivisionFacts.records.get(record.code)?.point ?? null;
    const row = (zone: string, estimated: boolean): string => {
      subdivisionZoneMap.set(record.code, { zone, guessed: estimated || SPLIT_ZONES[record.code] !== undefined, split: SPLIT_ZONES[record.code] !== undefined, capital: capital === null ? null : [rounded4(capital[0]), rounded4(capital[1])], middle: middle === null ? null : [rounded4(middle[0]), rounded4(middle[1])] });

      return `  ${literal([record.code, zone, estimated || SPLIT_ZONES[record.code] !== undefined ? 1 : 0, capital === null ? null : rounded4(capital[0]), capital === null ? null : rounded4(capital[1]), middle === null ? null : rounded4(middle[0]), middle === null ? null : rounded4(middle[1])])},`;
    };
    if (SPLIT_ZONES[record.code] !== undefined) usedSplits.add(record.code);
    // 1. Set by name, with its reason.
    const set = SUBDIVISION_ZONES[record.code];
    if (set !== undefined) {
      usedSubdivisionZones.add(record.code);
      subdivisionZoneRows.push(row(set.zone, set.estimated === true));
      zoneCounts.byName += 1;
      continue;
    }
    // 2. A territory with a country code of its own (US-GU is Guam) keeps that country's zone.
    const territory = record.code.split("-")[1]!;
    const territoryCountry = territory.length === 2 ? countries.find((one) => one.alpha2 === territory) : undefined;
    const territoryZones = territoryCountry !== undefined && territoryCountry.en === record.en ? (zonePoints.get(territory) ?? []) : [];
    if (territoryZones.length === 1) {
      subdivisionZoneRows.push(row(territoryZones[0]!.zone, false));
      zoneCounts.territory += 1;
      continue;
    }
    // 3. The subdivision's offset, then the canonical zone of that offset. The offset is Wikidata's where it names zones
    // (a zone named another way, "US/Eastern" for Quebec, is matched by its offset in January); of several offsets, the
    // nearest general zone's; with none from Wikidata, the nearest zone.tab city's (Galápagos is far from Quito).
    const given = wikidataZones.get(record.code) ?? [];
    const direct = given.filter((zone) => own.some((one) => one.zone === zone));
    const candidates = own.filter((one) => given.some((zone) => zone === one.zone || (offsetOf(one.zone) !== null && offsetOf(one.zone) === offsetOf(zone))));
    const nearest = <T extends { at: [number, number] }>(list: readonly T[]): T =>
      capital === null ? list[0]! : [...list].sort((a, b) => greatCircleKm(capital, a.at) - greatCircleKm(capital, b.at))[0]!;
    // A country's general zone ("Eastern (most areas)", "Pacific", "most of Chile"), not a part of one ("Central - IN (Perry)").
    const general = (one: { comment: string }): boolean => !one.comment.includes(" - ");
    if (direct.length === 1 && new Set(candidates.map((one) => one.zone)).size <= 1) {
      subdivisionZoneRows.push(row(direct[0]!, false));
      zoneCounts.named += 1;
      continue;
    }
    let offset: string | null;
    if (candidates.length > 0) {
      const offsets = new Set(candidates.map((one) => offsetOf(one.zone)));
      const pool = offsets.size === 1 ? candidates : candidates.filter(general).length > 0 ? candidates.filter(general) : candidates;
      offset = offsetOf(nearest(pool).zone);
      zoneCounts.chosen += 1;
    } else if (capital !== null) {
      offset = offsetOf(nearest(own).zone);
      zoneCounts.main += 1;
    } else {
      const countryCapital = facts.records.find((one) => one.alpha2 === record.country)?.capitalPoint ?? null;
      const fallback = capitalZoneOf(record.country, countryCapital === null ? null : { lat: countryCapital[0], lon: countryCapital[1] });
      if (fallback !== null) subdivisionZoneRows.push(row(fallback, true));
      zoneCounts.main += 1;
      continue;
    }
    // Within the offset: a zone zone.tab names for this subdivision's most areas (Eastern - MI (most areas) for
    // Michigan), else one whose principal city is the capital (Hobart), else the country capital's zone (Mexico City,
    // Madrid, São Paulo), else a general zone, else the nearest.
    const group = own.filter((one) => offsetOf(one.zone) === offset);
    const short = record.code.split("-")[1]!;
    const forIt = group.filter((one) => new RegExp(`\\b${short}\\b`).test(one.comment) && /\bmost\b/.test(one.comment));
    const countryCapital = facts.records.find((one) => one.alpha2 === record.country)?.capitalPoint ?? null;
    const capitalZone = capitalZoneOf(record.country, countryCapital === null ? null : { lat: countryCapital[0], lon: countryCapital[1] });
    // A zone whose principal city is the subdivision's capital, or within 30 km of it (Melbourne for Victoria).
    const atCapital = capital === null ? [] : group.filter((one) => greatCircleKm(capital, one.at) <= 30);
    const zone =
      forIt.length > 0
        ? nearest(forIt).zone
        : atCapital.length > 0
          ? nearest(atCapital).zone
        : group.some((one) => one.zone === capitalZone)
          ? capitalZone!
          : group.some(general)
            ? nearest(group.filter(general)).zone
            : nearest(group).zone;
    subdivisionZoneRows.push(row(zone, true));
  }
  const unusedSubdivisionZones = Object.keys(SUBDIVISION_ZONES).filter((code) => !usedSubdivisionZones.has(code));
  if (unusedSubdivisionZones.length > 0) throw new Error(`SUBDIVISION_ZONES names no subdivision of a country with several zones: ${unusedSubdivisionZones.join(", ")}`);
  const unusedSplits = Object.keys(SPLIT_ZONES).filter((code) => !usedSplits.has(code));
  if (unusedSplits.length > 0) throw new Error(`SPLIT_ZONES names no subdivision of a country with several zones: ${unusedSplits.join(", ")}`);
  console.log(`Subdivision zones: ${zoneCounts.named} named by Wikidata, ${zoneCounts.chosen} chosen of Wikidata's, ${zoneCounts.main} a main zone of the country, ${zoneCounts.byName} set by name, ${zoneCounts.territory} a territory's own.`);
  // The zones' principal cities, for timeZoneAt: [alpha2, lat, lon, zone], in zone.tab's order.
  const zoneRows = [...zonePoints.entries()].sort(([a], [b]) => byText(a, b)).flatMap(([code, list]) => list.map((one) => `  ${literal([code, rounded4(one.at[0]), rounded4(one.at[1]), one.zone])},`));
  writeDocumentedFile(
    join(OUT_DATA, "zones.data.ts"),
    header(`The principal city of each IANA time zone (${zoneRows.length}), for timeZoneAt in /facts.`, [IANA_SOURCE]) +
      `const ZONE_ROWS: readonly (readonly [string, number, number, string])[] = [\n${zoneRows.join("\n")}\n];\n\n` +
      `// ${WIKIDATA_ZONES_SOURCE(zonesFile.path)}\nconst SUBDIVISION_ZONE_ROWS: readonly (readonly [string, string, 0 | 1, number | null, number | null, number | null, number | null])[] = [\n${subdivisionZoneRows.join("\n")}\n];\n\nexport { SUBDIVISION_ZONE_ROWS, ZONE_ROWS };\n`,
  );
};

const lower = (alpha2: string): string => alpha2.toLowerCase();

// One file a country of the facts about its subdivisions, an entry a country, the loaders, and the record of what
// is known (docs/subdivision-facts.md). Row: shortCode|capitalEn|capitalJa|capitalReading|capitalLat|capitalLon|
// population|populationYear|areaKm2|areaYear|lat|lon, an absent value empty and trailing ones left off.
// The /groupings entry's table, one object a line, and docs/groupings.md.
const writeGroupings = (): void => {
  const { records, doc } = buildGroupings({
    countries: countries.map((country) => ({ alpha2: country.alpha2, continent: country.continent, en: country.en, ja: country.ja })),
    subdivisionCodes: new Set(subdivisions.map((record) => record.code)),
    territoriesEn,
    territoriesJa,
    containment: territoryContainment,
    continentNames: Object.fromEntries(Object.entries(CONTINENT_AREAS).map(([continent, area]) => [continent, regionNames(area)])),
    memberships: (factsSnapshot.answers as unknown as Record<string, Record<string, unknown[][]>>).memberships,
    cldrVersion: versions.cldrNames,
    snapshotRead: factsFile.read,
  });
  writeDocumentedFile(
    join(OUT_DATA, "groupings.data.ts"),
    header(`Every grouping (${records.length}): continents, UN M49 areas, international bodies, informal groupings and regions inside a country.`, [
      `${CLDR_SOURCE}: the continents' names, UN M49, the UN's members`,
      `${LIST_SOURCE}: each country's continent`,
      `${FACTS_SOURCE}: the dates members joined and left`,
      "scripts/groupings-config.ts (MIT): the bodies' members as each body lists them, the informal groupings and the regions inside a country",
    ]) +
      'import type { GroupingRow } from "../rows";\n\n' +
      `const GROUPING_ROWS: readonly GroupingRow[] = [\n${records.map((record) => `  ${literal(record)},`).join("\n")}\n];\n\n` +
      "export { GROUPING_ROWS };\n",
  );
  writeDocumentedFile(join(DOCS, "groupings.md"), doc.join("\n"));
};

// The /reserved entry's table, one object a line, and docs/reserved.md: scripts/reserved.ts says how.
const reservedFile = manifest.files.find((file) => file.path.startsWith("wikidata-reserved-"));
if (reservedFile === undefined) throw new Error("No reserved snapshot in data-sources/sources.json: run pnpm data:reserved");
const registryFile = readSource(manifest, "iana/language-subtag-regions.json");
const writeReserved = (): void => {
  const registry = JSON.parse(registryFile.text) as RegistrySnapshot;
  const { records, doc } = buildReserved({
    registry,
    snapshot: JSON.parse(readSource(manifest, reservedFile.path).text) as ReservedSnapshot,
    countryCodes: new Set(countries.map((country) => country.alpha2)),
    unMembers: new Set(territoryContainment.UN._contains),
    cldr: { en: territoriesEn, ja: territoriesJa, alpha3: codeMappings, subdivisionAlias: subdivisionAliases },
    subdivisions: subdivisions.map((record) => ({ code: record.code, en: record.en })),
    tidy,
  });
  writeDocumentedFile(
    join(OUT_DATA, "reserved.data.ts"),
    header(`The ${records.length} places outside ISO 3166-1, one object each.`, [
      `IANA Language Subtag Registry, File-Date ${registry.fileDate} (${sourceLine(manifest, "iana/language-subtag-regions.json")}): which codes are reserved`,
      `${CLDR_SOURCE}: the reserved codes' names and alpha-3 codes`,
      `Wikidata (CC0), the snapshot data-sources/${reservedFile.path}: the other names, parents, subdivisions and years`,
      "scripts/reserved-config.ts (MIT): the items, and the user-assigned codes with the flag set that uses them",
    ]) +
      'import type { ReservedRow } from "../rows";\n\n' +
      `const RESERVED_ROWS: readonly ReservedRow[] = [\n${records.map((row) => `  ${literal(row)},`).join("\n")}\n];\n\n` +
      `/**\n * The day the Wikidata snapshot of the places outside ISO 3166-1 was read.\n *\n * @example\n * \`\`\`ts\n * import { RESERVED_READ } from "@johnmorrisdotca/kuni/reserved";\n *\n * RESERVED_READ; // "${reservedFile.read}"\n * \`\`\`\n */\nconst RESERVED_READ = ${literal(reservedFile.read)};\n\n` +
      "export { RESERVED_READ, RESERVED_ROWS };\n",
  );
  writeDocumentedFile(join(DOCS, "reserved.md"), doc.join("\n"));
};

// The /withdrawn entry's table, one object a line, and docs/withdrawn.md.
const writeWithdrawn = (): void => {
  const { records } = withdrawn;
  const rows = records.map(({ items: _items, filled: _filled, ...row }) => row);
  writeDocumentedFile(
    join(OUT_DATA, "withdrawn.data.ts"),
    header(`The ${records.length} withdrawn countries of ISO 3166-3, one object each.`, [
      `Wikidata (CC0), the snapshot data-sources/${codesFile.path}: the codes, names, years and successors`,
      "scripts/withdrawn-config.ts (MIT): the few codes, years, names and successors Wikidata does not give, with the reasons",
    ]) +
      'import type { WithdrawnRow } from "../rows";\n\n' +
      `const WITHDRAWN_ROWS: readonly WithdrawnRow[] = [\n${rows.map((row) => `  ${literal(row)},`).join("\n")}\n];\n\n` +
      `/**\n * The day the Wikidata snapshot of the withdrawn codes was read.\n *\n * @example\n * \`\`\`ts\n * import { WITHDRAWN_READ } from "@johnmorrisdotca/kuni/withdrawn";\n *\n * WITHDRAWN_READ; // "${codesFile.read}"\n * \`\`\`\n */\nconst WITHDRAWN_READ = ${literal(codesFile.read)};\n\n` +
      "export { WITHDRAWN_READ, WITHDRAWN_ROWS };\n",
  );
  writeDocumentedFile(join(DOCS, "withdrawn.md"), withdrawnDoc(records, codesSnapshot, withdrawn.ioc.size).join("\n"));
};

// The /trivia entry's table, a row a country, and docs/trivia.md: scripts/trivia.ts says how. The largest cities are
// chosen from each country's own, in the order writeCities ranks them, so this is written after the cities.
// Row: [alpha2, inception year, inception day, official languages, largest city's id, its English name, its Japanese
// name]; the languages are one string with spaces between; trailing nulls are left off.
const triviaCities = new Map<string, TriviaCity[]>();
const triviaFile = manifest.files.find((file) => file.path.startsWith("wikidata-trivia-"));
if (triviaFile === undefined) throw new Error("No trivia snapshot in data-sources/sources.json: run pnpm data:trivia");
const writeTrivia = (): void => {
  const { records, doc } = buildTrivia({
    snapshot: JSON.parse(readSource(manifest, triviaFile.path).text) as TriviaSnapshot,
    countries: countries.map((country) => ({ alpha2: country.alpha2, en: country.en })),
    itemOf: facts.itemOf,
    territoryInfo: dig(readJson("cldr-core/supplemental/territoryInfo.json"), ["supplemental", "territoryInfo"]) as Parameters<typeof buildTrivia>[0]["territoryInfo"],
    cities: triviaCities,
    censusRanked: new Set(Object.keys(URBAN_FACTS)),
  });
  const rows = records.map((record) => {
    const row: unknown[] = [record.alpha2, record.year, record.day, joined(record.officialLanguages, " "), record.largestCity?.id ?? null, record.largestCity?.en ?? null, record.largestCity?.ja ?? null];
    while (row[row.length - 1] === null) row.pop();

    return `  ${literal(row)},`;
  });
  writeDocumentedFile(
    join(OUT_DATA, "trivia.data.ts"),
    header(`The trivia about every country (${records.length}), one row each; src/trivia.ts says what the columns are.`, [
      `Wikidata (CC0), the snapshot data-sources/${triviaFile.path}: when each began`,
      `${CLDR_SOURCE}: official languages (territoryInfo)`,
      "The cities of /cities, by the people of the city itself, with the official figures of scripts/largest-city.ts: the largest city",
    ]) +
      'import type { TriviaRow } from "../rows";\n\n' +
      `const TRIVIA_ROWS: readonly TriviaRow[] = [\n${rows.join("\n")}\n];\n\n` +
      `/**\n * The day the Wikidata snapshot of the trivia was read.\n *\n * @example\n * \`\`\`ts\n * import { TRIVIA_READ } from "@johnmorrisdotca/kuni/trivia";\n *\n * TRIVIA_READ; // "${triviaFile.read}"\n * \`\`\`\n */\nconst TRIVIA_READ = ${literal(triviaFile.read)};\n\n` +
      "export { TRIVIA_READ, TRIVIA_ROWS };\n",
  );
  writeDocumentedFile(join(DOCS, "trivia.md"), doc.join("\n"));
};

// The four tiers of /cities (src/data/cities-<tier>.data.ts, src/cities/<tier>.ts) and docs/cities.md.
const writeCities = (): void => {
  const citiesFile = manifest.files.find((file) => file.path.startsWith("wikidata-cities-"));
  const neFile = manifest.files.find((file) => file.path.startsWith("natural-earth-populated-places-"));
  if (citiesFile === undefined || neFile === undefined) throw new Error("No cities snapshot in data-sources/sources.json: run pnpm data:cities");
  const snapshot = JSON.parse(readSource(manifest, citiesFile.path).text) as CitiesSnapshot;
  // The cities the main query cannot see (a municipality of the Netherlands is no kind of settlement in Wikidata):
  // added where the main snapshot has no item of that number (scripts/fetch-cities-extra.ts).
  const extraFile = manifest.files.find((file) => file.path.startsWith("wikidata-cities-extra-"));
  if (extraFile !== undefined) {
    const known = new Set(snapshot.items.map((item) => item[0]));
    // The town and the municipality of one name (Purmerend, Hoorn): the town of the main snapshot, within 25 km, is kept.
    const plain = (text: string | null) => (text ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
    const byName = new Map<string, [number, number][]>();
    for (const item of snapshot.items) if (item[1] !== null && item[5] !== null) byName.set(plain(item[1]), [...(byName.get(plain(item[1])) ?? []), item[5]]);
    const near = (a: [number, number], b: [number, number]) => {
      const rad = Math.PI / 180;
      const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
      return 12742 * Math.asin(Math.sqrt(h)) <= 25;
    };
    const extra = (JSON.parse(readSource(manifest, extraFile.path).text) as CitiesSnapshot).items.filter(
      (item) => !known.has(item[0]) && !(item[5] !== null && (byName.get(plain(item[1])) ?? []).some((point) => near(point, item[5]!))),
    );
    snapshot.items = [...snapshot.items, ...extra];
  }
  const naturalEarth = JSON.parse(readSource(manifest, neFile.path).text) as NaturalEarthFile;
  // The metropolitan areas round the cities (scripts/fetch-metros.ts): which is a city's own is decided in buildCities.
  const metrosFile = manifest.files.find((file) => file.path.startsWith("wikidata-metros-"));
  if (metrosFile === undefined) throw new Error("No metros snapshot in data-sources/sources.json: run node scripts/fetch-metros.ts");
  const metros = JSON.parse(readSource(manifest, metrosFile.path).text) as MetrosSnapshot;
  const statcan = JSON.parse(readSource(manifest, "statcan-cma-2021.json").text) as StatcanSnapshot;
  // The official urban areas a city is ranked by (scripts/fetch-urban.ts).
  const urbanFile = manifest.files.find((file) => file.path.startsWith("urban-areas-"));
  if (urbanFile === undefined) throw new Error("No urban areas in data-sources/sources.json: run node scripts/fetch-urban.ts");
  const urban = JSON.parse(readSource(manifest, urbanFile.path).text) as UrbanSnapshot;
  // What each figure rests on (scripts/fetch-city-populations.ts), so a figure that is not the city's own is left out.
  const populationsFile = manifest.files.find((file) => file.path.startsWith("wikidata-city-populations-"));
  if (populationsFile === undefined) throw new Error("No city populations in data-sources/sources.json: run pnpm data:populations");
  const populations = JSON.parse(readSource(manifest, populationsFile.path).text) as PopulationsSnapshot;
  // The people of each country and first-level subdivision, with the items that are it or its capital: a figure of a
  // town that is neither and is its subdivision's is the subdivision's.
  const answers = factsSnapshot.answers as unknown as Record<string, Record<string, unknown[][]>>;
  const itemsOf = (rows: unknown[][] | undefined, columns: number[]): string[] => [...new Set((rows ?? []).flatMap((row) => columns.map((at) => row[at]).filter((one): one is string => typeof one === "string")))];
  type AreaFacts = { en: string; population: number | null; items: string[]; year?: number | null };
  const areas = new Map<string, AreaFacts>([
    ...facts.records.map((record): [string, AreaFacts] => [record.alpha2, { en: countries.find((one) => one.alpha2 === record.alpha2)?.en ?? record.alpha2, population: record.population, items: itemsOf(answers.items?.[record.alpha2], [0]) }]),
    // Every level: a city's figure is held to each subdivision it lies in (scripts/cities-config.ts, SUBDIVISION_SHARE); the first level alone is held to AREA_SHARE.
    ...subdivisions
      .map((record): [string, AreaFacts] => {
        // Where Wikidata gives the code to an item of its capital's name (PT-05 to the municipality of Castelo Branco),
        // its figure is that town's, not the subdivision's: none is used.
        const labels = new Set((answers.subdivisionLabels?.[record.code] ?? []).map((row) => row[1]));
        const town = (answers.subdivisionCapitals?.[record.code] ?? []).some((row) => labels.has(row[2]));

        return [record.code, { en: record.en, population: town ? null : (subdivisionFacts.records.get(record.code)?.population ?? null), year: town ? null : (subdivisionFacts.records.get(record.code)?.populationYear ?? null), items: itemsOf([...(answers.subdivisionLabels?.[record.code] ?? []), ...(answers.subdivisionCapitals?.[record.code] ?? [])], [0, 1]) }];
      }),
  ]);
  const { rows, tiers, report } = buildCities({
    confirmed: SAME_CENSUS_CONFIRMED,
    populations,
    areas,
    cityPopulations: CITY_POPULATIONS,
    snapshot,
    naturalEarth,
    metros,
    statcan,
    urban,
    oecdNames: Object.fromEntries(Object.entries(OECD_AREAS).map(([code, { city }]) => [code, city])),
    insideAreas: Object.fromEntries(Object.entries(INSIDE_AREAS).map(([city, { head }]) => [city, head])),
    insideSubdivisions: Object.fromEntries(Object.entries(INSIDE_SUBDIVISIONS).map(([code, { head }]) => [code, head])),
    levels: new Map(subdivisions.filter((record) => record.level === 1).map((record) => [record.code, record.level])),
    countries: new Set(countries.map((country) => country.alpha2)),
    subdivisions: new Set(subdivisions.map((record) => record.code)),
    capitalNames: new Map(countries.flatMap((country) => (country.capital === null ? [] : [[country.alpha2, country.capital] as [string, string]]))),
  });
  checkCapitalNames(rows);
  for (const id of Object.keys(CITY_POPULATIONS)) if (!report.figures.setByHand.includes(id)) throw new Error(`CITY_POPULATIONS (scripts/city-populations.ts): ${id} is no city now; look at it again`);
  console.log(`Figures: ${report.figures.estimateSite.length} a web site's estimate, ${report.figures.areaFigure.length} a larger area's, ${report.figures.subdivisionFigure.length} above a subdivision's, ${report.figures.naturalEarthFigure.length} a Natural Earth figure above one's, ${report.figures.ibgeCensus.length} IBGE's census over its estimate, ${report.sameCensus.length} identical census figures of two cities, ${report.figures.setByHand.length} set by hand; ${report.figures.land.length} items are land, not a town; ${Object.values(report.ownCountry).reduce((sum, one) => sum + one, 0)} cities in a territory's own country.`);
  {
    const names = new Map(rows.map((row) => [`Q${row[0]}`, row[7]]));
    for (const group of report.sameCensus) console.log(`  Identical census figure (${group.country}, ${group.value}, ${group.day ?? "no day"}): ${group.ids.map((id) => `${names.get(id) ?? id} (${id})`).join(", ")}; ${group.kept === null ? "all refused" : `${names.get(group.kept) ?? group.kept} keeps it, the others refused`}`);
  }
  if (process.env.KUNI_FIGURES !== undefined) for (const [kind, ids] of Object.entries(report.figures)) console.log(`  ${kind}: ${ids.join(" ")}`);
  console.log(`Cities: ${report.withMetro} head an urban area, ${report.inMetroOf} lie inside another city's; ${report.areasUnmatched.length} official areas name no city kuni has${process.env.KUNI_AREAS === undefined ? "" : `: ${report.areasUnmatched.join("; ")}`}.`);
  // Each Japanese name's reading in hiragana: Wikidata's reading in kana (P1814) where the name is Wikidata's own label
  // (not Natural Earth's, bit 1, nor one written for this package, bit 8), else the name itself where its words are kana
  // (readingOfName).
  const readingsFile = manifest.files.find((file) => file.path.startsWith("wikidata-city-readings-"));
  if (readingsFile === undefined) throw new Error("No city readings in data-sources/sources.json: run node scripts/fetch-readings.ts");
  const kana = new Map((JSON.parse(readSource(manifest, readingsFile.path).text) as { readings: [number, string][] }).readings);
  // Then, for a city of Japan, Japan Post's reading of the municipality of that name in its prefecture (the first two
  // digits of the local government code are the prefecture's, as in JP-35); a town in a district (勇払郡安平町) is
  // found by its own name too, read after the district's グン, where its prefecture has one town of that name.
  const postFile = manifest.files.find((file) => file.path.startsWith("japan-post-municipalities-"));
  if (postFile === undefined) throw new Error("No Japan Post municipalities in data-sources/sources.json: run node scripts/fetch-japan-post.ts");
  const postReadings = new Map<string, string | null>();
  const addPost = (key: string, reading: string | null): void => {
    postReadings.set(key, postReadings.has(key) && postReadings.get(key) !== reading ? null : reading);
  };
  for (const [code, , name, katakana] of (JSON.parse(readSource(manifest, postFile.path).text) as { municipalities: [string, string, string, string][] }).municipalities) {
    const prefecture = `JP-${code.slice(0, 2)}`;
    addPost(`${prefecture} ${name}`, hiraganaOf(katakana));
    const district = /^(.+?郡)(.+)$/u.exec(name);
    const split = katakana.indexOf("グン");
    if (district !== null && split > 0 && katakana.indexOf("グン", split + 1) < 0) addPost(`${prefecture} ${district[2]}`, hiraganaOf(katakana.slice(split + 2)));
  }
  const readings = new Map<number | string, string>();
  for (const row of rows) {
    if (row[8] === null) continue;
    const fromWikidata = typeof row[0] === "number" && (row[13] & 9) === 0 ? kana.get(row[0]) : undefined;
    const fromPost = row[5] === "JP" && row[6] !== null ? (postReadings.get(`${row[6]} ${row[8]}`) ?? null) : null;
    const fill = CITY_READING_FILLS[typeof row[0] === "number" ? `Q${row[0]}` : row[0]];
    if (fill !== undefined && fill[0] !== row[8]) throw new Error(`CITY_READING_FILLS reads Q${row[0]} as ${fill[0]}, but its Japanese name is now ${row[8]}`);
    // A name in kana is read from itself, so a suffix is kept (コザン県, こざんけん); a name in kanji only from a source.
    const reading = readingOfName(row[8]) ?? (fromWikidata === undefined ? null : hiraganaOf(fromWikidata)) ?? fromPost ?? fill?.[1] ?? null;
    if (reading !== null) readings.set(row[0], reading);
  }
  console.log(`Readings: ${readings.size} of ${rows.filter((row) => row[8] !== null).length} Japanese city names.`);
  // Each city's time zone (from zone.tab and Wikidata's subdivision zones) and elevation (Wikidata's): scripts/city-facts.ts says
  // how each is chosen.
  const elevationsFile = manifest.files.find((file) => file.path.startsWith("wikidata-city-elevations-"));
  if (elevationsFile === undefined) throw new Error("No city elevations in data-sources/sources.json: run node scripts/fetch-city-elevations.ts");
  const countryZoneLists = new Map<string, string[]>();
  const countryZones = (alpha2: string): readonly string[] => {
    if (!countryZoneLists.has(alpha2)) {
      const zones = new Set(zonesOf.get(alpha2) ?? []);
      const capital = facts.records.find((one) => one.alpha2 === alpha2)?.capitalPoint ?? null;
      const capitalZone = capitalZoneOf(alpha2, capital === null ? null : { lat: capital[0], lon: capital[1] });
      if (capitalZone !== null) zones.add(capitalZone);
      countryZoneLists.set(alpha2, [...zones]);
    }

    return countryZoneLists.get(alpha2)!;
  };
  const cityFacts = buildCityFacts({
    rows,
    elevations: new Map((JSON.parse(readSource(manifest, elevationsFile.path).text) as { elevations: [number, number[]][] }).elevations),
    countryZones,
    principal: zonePoints,
    subdivisionZones: subdivisionZoneMap,
    distanceKm: greatCircleKm,
    overrides: CITY_ZONES,
    droppedElevations: CITY_ELEVATION_DROPPED,
  });
  const factsReport = cityFacts.report;
  console.log(
    `City zones: ${factsReport.zoneOfOneZoneCountry} a country's one zone, ${factsReport.zoneOfSubdivision} a subdivision's, ${factsReport.zoneAtZoneTabCity} at a zone.tab city, ${factsReport.zoneNamed} set by id, ${factsReport.zoneEstimated} estimated (${factsReport.zoneEstimatedBySubdivision} by the zone kuni chose for the subdivision, of which ${factsReport.zoneEstimatedInSplitSubdivision} in a subdivision split between zones; ${factsReport.zoneEstimatedWithoutSubdivision} by the nearest zone.tab city, in no subdivision), ${factsReport.zoneNone} none, of ${factsReport.cities}.`,
  );
  console.log(`City elevations: ${factsReport.elevation} of ${factsReport.cities} (${factsReport.elevationManyValues} had several values, ${factsReport.elevationDroppedSpread} left out for spread, ${factsReport.elevationDroppedRange} for range, ${factsReport.elevationDroppedOutlier} for standing out from the cities round them, ${factsReport.elevationDroppedById} by id).`);
  // Ids never change between releases: every id a past release had is still a city's or is in the alias file.
  const current = new Set(rows.map((row) => (typeof row[0] === "number" ? `Q${row[0]}` : row[0])));
  const idsFile = join(ROOT, "data-sources", "city-ids.json");
  const aliasFile = join(ROOT, "data-sources", "city-id-aliases.json");
  const released = existsSync(idsFile) ? (JSON.parse(readFileSync(idsFile, "utf8")) as { ids: (number | string)[] }).ids : [];
  // A civil township left out answers with the city the build chose for it, or with none (report.townshipCities);
  // an entry in the file wins.
  const aliases = { ...report.townshipCities, ...(existsSync(aliasFile) ? (JSON.parse(readFileSync(aliasFile, "utf8")) as { aliases: Record<string, string | null> }).aliases : {}) };
  const unresolved = unresolvedIds(released, current, aliases);
  if (unresolved.length > 0) throw new Error(`${unresolved.length} city ids of an earlier release are in no tier now (${unresolved.slice(0, 12).join(", ")}...): add each to data-sources/city-id-aliases.json, with the id of the city it was merged into, or null if it was removed`);
  for (const [old, target] of Object.entries(aliases)) if (target !== null && !current.has(target)) throw new Error(`data-sources/city-id-aliases.json: ${old} answers with ${target}, which is not a city now`);
  // The ids of a release are recorded only when asked (`pnpm data:record-ids`, at the release), so that an id nobody has used yet can still go.
  if (args.includes("--record-ids")) {
    const everything = [...new Set([...released, ...[...current].map((id) => (id.startsWith("Q") ? Number(id.slice(1)) : id))])];
    everything.sort((a, b) => (typeof a === "number" && typeof b === "number" ? a - b : typeof a === "number" ? -1 : typeof b === "number" ? 1 : String(a).localeCompare(String(b), "en", { numeric: true })));
    writeFileSync(idsFile, `${JSON.stringify({ note: "Every city id a release has had; scripts/build-data.ts refuses a build that loses one without an entry in city-id-aliases.json. Written by pnpm data:record-ids at a release.", ids: everything })}\n`);
  }
  if (!existsSync(aliasFile)) writeFileSync(aliasFile, `${JSON.stringify({ note: "An id that is no longer a city's: the id of the city it was merged into, or null where it was removed", aliases: {} }, null, 2)}\n`);
  writeDocumentedFile(join(OUT_DATA, "city-aliases.data.ts"), cityAliases(aliases, current));
  writeDocumentedFile(
    join(OUT_DATA, "city-continents.data.ts"),
    `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.\n// The continent of every country, in kuni's seven-continent groupings, so that a city carries its continent without the countries' table.\n\nconst CITY_CONTINENTS: Readonly<Record<string, string>> = {\n${countries.map((country) => `  ${country.alpha2}: ${JSON.stringify(country.continent)},`).join("\n")}\n};\n\nexport { CITY_CONTINENTS };\n`,
  );
  mkdirSync(join(ROOT, "src", "cities"), { recursive: true });
  for (const tier of Object.keys(tiers) as TierName[]) {
    if (!TIER_FILES[tier].file) {
      rmSync(join(OUT_DATA, `cities-${tier}.data.ts`), { force: true });
      rmSync(join(ROOT, "src", "cities", `${tier}.ts`), { force: true });
      continue;
    }
    const files = cityFiles(tier, tiers[tier], snapshot.read, naturalEarth.release, readings, cityFacts.facts);
    writeDocumentedFile(join(OUT_DATA, `cities-${tier}.data.ts`), files.data);
    writeDocumentedFile(join(ROOT, "src", "cities", `${tier}.ts`), files.entry);
  }
  // One file a country, every tier together, for a page that wants one country's cities (the place picker).
  const OUT_CITY_COUNTRIES = join(OUT_DATA, "cities-by-country");
  rmSync(OUT_CITY_COUNTRIES, { recursive: true, force: true });
  mkdirSync(OUT_CITY_COUNTRIES, { recursive: true });
  for (const file of readdirSync(join(ROOT, "src", "cities"))) if (/^([a-z]{2}|names-[a-z]{2}|(capitals|100k)-[a-z0-9-]+)\.ts$/.test(file)) rmSync(join(ROOT, "src", "cities", file));
  const byCountryRows = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byCountryRows.get(row[5]) ?? [];
    list.push(row);
    byCountryRows.set(row[5], list);
  }
  const withCities = [...byCountryRows.keys()].sort(byText);
  for (const alpha2 of withCities) {
    const own = byCountryRows.get(alpha2)!.sort(byRank);
    triviaCities.set(alpha2, own.map((row) => ({ id: typeof row[0] === "number" ? `Q${row[0]}` : row[0], en: row[7], ja: row[8], population: row[3] })));
    const files = countryCityFiles(alpha2, own, countries.find((country) => country.alpha2 === alpha2)!.en, readings, cityFacts.facts);
    writeDocumentedFile(join(OUT_CITY_COUNTRIES, `${alpha2.toLowerCase()}.data.ts`), files.data);
    writeDocumentedFile(join(ROOT, "src", "cities", `${alpha2.toLowerCase()}.ts`), files.entry);
    writeDocumentedFile(join(ROOT, "src", "cities", `names-${alpha2.toLowerCase()}.ts`), countryNames(alpha2, own, countries.find((country) => country.alpha2 === alpha2)!.en, readings));
  }
  // The capitals and the 100k tier again, in parts by the first letter of a word of a name, for a search from the start of a word.
  for (const tier of SPLIT_TIERS) for (const part of startParts(tier, tiers[tier], readings, cityFacts.facts)) writeDocumentedFile(join(ROOT, "src", "cities", `${tier}-${part.key}.ts`), part.entry);
  writeDocumentedFile(join(OUT_DATA, "city-start-loaders.data.ts"), startLoaders(withCities.map((code) => code.toLowerCase())));
  writeDocumentedFile(join(OUT_DATA, "city-loaders.data.ts"), cityLoaders(withCities.map((code) => code.toLowerCase())));
  writeDocumentedFile(join(OUT_DATA, "city-index.data.ts"), cityIndex(rows));
  // The Japanese city names a short label must keep whole: those whose 市 or 区 dropped would give a country's name
  // (クウェート市 is not クウェート, the country).
  const countryJa = new Set(countries.flatMap((country) => [country.ja, country.shortJa].filter((name): name is string => typeof name === "string" && name !== "")));
  const keep = [...new Set(rows.flatMap((row) => (row[8] !== null && /[市区]$/.test(row[8]) && countryJa.has(row[8].slice(0, -1)) ? [row[8]] : [])))].sort();
  writeDocumentedFile(
    join(OUT_DATA, "ja-short.data.ts"),
    `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.\n// The Japanese city names src/ja-short.ts keeps whole: 市 or 区 dropped, each would be a country's name.\n\nconst JA_SHORT_KEEP: ReadonlySet<string> = new Set(${JSON.stringify(keep)});\n\nexport { JA_SHORT_KEEP };\n`,
  );
  writeDocumentedFile(join(DOCS, "cities.md"), citiesDoc(report, snapshot, naturalEarth, factsReport).join("\n"));
};

// The capitals with a role (scripts/capitals-config.ts): one row a country that has an entry, [alpha2, [[en, ja, role,
// note], ...]], with the note null where there is none; and the record of what each says and where it was read
// (docs/capitals.md). A city's English and Japanese names must be kuni's own: the country's capital, or its name in /cities.
const checkCapitalNames = (cityRows: readonly (readonly (string | number | null)[])[]): void => {
  const problems: string[] = [];
  for (const [alpha2, entries] of Object.entries(CAPITALS)) {
    const country = countries.find((one) => one.alpha2 === alpha2);
    if (country === undefined) {
      problems.push(`${alpha2} is not a country`);
      continue;
    }
    for (const entry of entries) {
      const own = country.capital === entry.en ? country.capitalJa : null;
      const city = cityRows.find((row) => row[5] === alpha2 && row[7] === entry.en);
      const ja = own ?? (city?.[8] as string | null | undefined) ?? null;
      if (ja === null) problems.push(`${alpha2} ${entry.en}: kuni has no Japanese name for it`);
      else if (ja !== entry.ja) problems.push(`${alpha2} ${entry.en}: CAPITALS says ${entry.ja}, kuni's name is ${ja}`);
      if (entry.sources.length === 0 || entry.sources.some((source) => !/^https:\/\/[^ ]+$/.test(source.url) || source.quote.trim() === "")) problems.push(`${alpha2} ${entry.en}: every entry needs a source address and the quoted line`);
    }
  }
  if (problems.length > 0) throw new Error(`CAPITALS:\n${problems.join("\n")}`);
};

const writeCapitals = (): void => {
  const rows = Object.entries(CAPITALS)
    .sort(([a], [b]) => byText(a, b))
    .map(([alpha2, entries]) => `  ${literal([alpha2, entries.map((entry) => [entry.en, entry.ja, entry.role, entry.note ?? null])])},`);
  writeDocumentedFile(
    join(OUT_DATA, "capitals.data.ts"),
    header(`The capitals with a role of ${rows.length} countries; src/capitals.ts says what the columns are.`, [`Written for this package, scripts/capitals-config.ts (MIT), each from its own government's page, read on ${CAPITALS_READ}; Japanese names from kuni's own`]) +
      'import type { CapitalsRow } from "../rows";\n\n' +
      `/**\n * The day the capitals' pages were read: every role in \`capitalsOf\` is as the country's own government page said on this day.\n *\n * @example\n * \`\`\`ts\n * import { CAPITALS_READ, capitalsOf } from "@johnmorrisdotca/kuni/capitals";\n *\n * console.log(capitalsOf("ZA")?.length, CAPITALS_READ); // 3 "${CAPITALS_READ}"\n * \`\`\`\n */\nconst CAPITALS_READ = ${literal(CAPITALS_READ)};\n\n` +
      `const CAPITAL_ROWS: readonly CapitalsRow[] = [\n${rows.join("\n")}\n];\n\n` +
      "export { CAPITAL_ROWS, CAPITALS_READ };\n",
  );
  const lines = [
    "# Capitals with a role",
    "",
    `Written by scripts/build-data.ts from scripts/capitals-config.ts; do not edit by hand. The ${rows.length} countries below have more than one capital city, or a capital kuni's \`capital\` does not name alone. For each city: the role, and the page of the country's own government or law that says so, with the line quoted, read on ${CAPITALS_READ}. \`capital\` is unchanged; \`capitalsOf(code)\` in \`/facts\` is the table, \`null\` for a country with no entry here.`,
    "",
    "The roles are `official`, `administrative`, `legislative`, `judicial`, `seat` (of government), `political` and `economic`. A source's \"commercial\" capital is `economic`, and the source's word is in the note; where a source's word is another (constitutional), the role is the nearest and the word is in the note. A role needs a line that says it: a city a page only says houses the government is in a note, not in the list.",
    "",
  ];
  for (const [alpha2, entries] of Object.entries(CAPITALS).sort(([a], [b]) => byText(a, b))) {
    const country = countries.find((one) => one.alpha2 === alpha2)!;
    lines.push(`## ${alpha2} ${country.en}`, "", `\`capital\` is ${country.capital}.`, "", "| City | 日本語 | Role | Note | Source | Line |", "|---|---|---|---|---|---|");
    for (const entry of entries) lines.push(`| ${entry.en} | ${entry.ja} | ${entry.role} | ${entry.note ?? ""} | ${entry.sources.map((source) => `[${source.by}: ${source.title.replace(/\|/g, "/")}](${source.url})`).join("<br>")} | ${entry.sources.map((source) => `"${source.quote.replace(/\|/g, "/")}"`).join("<br>")} |`);
    lines.push("");
  }
  writeDocumentedFile(join(DOCS, "capitals.md"), lines.join("\n"));
};

const writeSubdivisionFacts = (): void => {
  mkdirSync(OUT_FACT_TABLES, { recursive: true });
  mkdirSync(OUT_FACT_ENTRIES, { recursive: true });
  const names: string[] = [];
  const text = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
  for (const [alpha2, records] of byCountry) {
    const rows = records.map((record) => {
      const fact = subdivisionFacts.records.get(record.code)!;
      const fields = [record.shortCode, fact.capitalEn, fact.capitalJa, fact.capitalReading, fact.capitalPoint?.[0], fact.capitalPoint?.[1], fact.population, fact.populationYear, fact.area, fact.areaYear, fact.point?.[0], fact.point?.[1]].map(text);
      for (const field of fields) if (/[|\n`\\]|\$\{/.test(field)) throw new Error(`${record.code}: "${field}" cannot be written in a row`);
      while (fields.length > 1 && fields[fields.length - 1] === "") fields.pop();

      return fields.join("|");
    });
    const name = lower(alpha2);
    names.push(name);
    const named = countries.find((one) => one.alpha2 === alpha2)!;
    writeDocumentedFile(
      join(OUT_FACT_TABLES, `${name}.data.ts`),
      header(`The facts about the ${records.length} subdivisions of ${named.en} (${alpha2}): capitals, population, area, coordinates.`, [`${FACTS_SOURCE}`]) +
        'import type { SubdivisionFactsTable } from "../../rows";\n\n' +
        `const ${alpha2}: SubdivisionFactsTable = {\n  country: ${literal(alpha2)},\n  rows: \`${rows.join("\n")}\`,\n};\n\nexport { ${alpha2} };\n`,
    );
    writeDocumentedFile(
      join(OUT_FACT_ENTRIES, `${name}.ts`),
      [
        "// Generated by scripts/build-data.ts. Do not edit by hand.",
        `// The entry @johnmorrisdotca/kuni/subdivision-facts/${name}: the facts about the ${records.length} subdivisions of ${named.en}.`,
        "",
        `import { ${alpha2} } from "../data/subdivision-facts/${name}.data";`,
        'import { expandSubdivisionFacts } from "../rows";',
        'import type { SubdivisionFacts } from "../types";',
        "",
        "/**",
        ` * The facts about the subdivisions of ${named.en}, in code order, one for each subdivision, every level. Also the default export.`,
        " *",
        " * @example",
        " * ```ts",
        ` * import facts from "@johnmorrisdotca/kuni/subdivision-facts/${name}";`,
        " *",
        ` * facts.length;    // ${records.length}`,
        ` * facts[0].code;   // ${literal(records[0].code)}`,
        " * ```",
        " */",
        `const SUBDIVISION_FACTS: readonly SubdivisionFacts[] = expandSubdivisionFacts(${alpha2});`,
        "",
        "export default SUBDIVISION_FACTS;",
        "export { SUBDIVISION_FACTS };",
        "",
      ].join("\n"),
    );
  }
  for (const file of readdirSync(OUT_FACT_TABLES)) if (!names.includes(file.slice(0, 2))) rmSync(join(OUT_FACT_TABLES, file));
  for (const file of readdirSync(OUT_FACT_ENTRIES)) if (!names.includes(file.slice(0, 2))) rmSync(join(OUT_FACT_ENTRIES, file));
  names.sort(byText);
  writeDocumentedFile(
    join(OUT_DATA, "fact-loaders.data.ts"),
    header(`One dynamic import for each of the ${names.length} countries with subdivisions, for loadSubdivisionFacts.`, [FACTS_SOURCE]) +
      'import type { SubdivisionFacts } from "../types";\n\n' +
      "type FactsLoader = () => Promise<{ SUBDIVISION_FACTS: readonly SubdivisionFacts[] }>;\n\n" +
      `const FACT_LOADERS: Readonly<Record<string, FactsLoader>> = {\n${names.map((name) => `  ${name}: () => import("../subdivision-facts/${name}.js"),`).join("\n")}\n};\n\n` +
      "export { FACT_LOADERS };\nexport type { FactsLoader };\n",
  );

  // The record: how much is known, country by country, and why the rest is not.
  const fields = ["capital", "population", "area", "point"] as const;
  const all = [...subdivisionFacts.gaps.entries()];
  const firsts = subdivisions.filter((record) => record.level === 1).map((record) => record.code);
  const known = (codes: string[], field: (typeof fields)[number]): number => codes.filter((code) => subdivisionFacts.gaps.get(code)![field] === null).length;
  const why = (field: (typeof fields)[number]): string =>
    (["none", "no item", "items disagree", "two capitals"] as const)
      .map((gap) => [gap, all.filter(([, gaps]) => gaps[field] === gap).length] as const)
      .filter(([, count]) => count > 0)
      .map(([gap, count]) => `${count} ${gap}`)
      .join(", ");
  const lines = [
    "# The facts about subdivisions: what is known",
    "",
    "Written by `pnpm data` (scripts/build-data.ts); do not edit by hand. The rules are at the top of",
    "`scripts/subdivision-facts.ts`. Every figure is Wikidata's (CC0), from the snapshot",
    `\`${factsFile.path}\`. The overrides below identify the seat of government among ambiguous capital entries. A missing or unresolved fact is \`null\`.`,
    "",
    "| Fact | Level 1 | All levels | Why the rest are null |",
    "| --- | --- | --- | --- |",
    ...fields.map((field) => `| ${field} | ${known(firsts, field)} of ${firsts.length} | ${known(all.map(([code]) => code), field)} of ${all.length} | ${why(field)} |`),
    "",
    "*none*: Wikidata gives no such statement. *no item*: no current Wikidata item holds the code. *items disagree*:",
    "two items hold the code (a city and the district of the same name) and give different values. *two capitals*:",
    "Wikidata names two current capitals.",
    "",
    `Capitals with a Japanese name: ${[...subdivisionFacts.records.values()].filter((record) => record.capitalJa !== null).length}; with a reading in kana: ${[...subdivisionFacts.records.values()].filter((record) => record.capitalReading !== null).length}.`,
    "",
    "## Capitals named by hand",
    "",
    ...Object.entries(SUBDIVISION_CAPITALS).map(([code, { item, why: reason }]) => `- **${code}**, ${item}: ${reason}`),
    "",
    "## By country, level 1",
    "",
    "| Country | Level 1 | Capital | Population | Area | Point |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const [alpha2, records] of [...byCountry.entries()].sort((a, b) => byText(a[0], b[0]))) {
    const codes = records.filter((record) => record.level === 1).map((record) => record.code);
    lines.push(`| ${alpha2} | ${codes.length} | ${fields.map((field) => known(codes, field)).join(" | ")} |`);
  }
  lines.push("");
  writeDocumentedFile(join(DOCS, "subdivision-facts.md"), lines.join("\n"));
};



const writeSubdivisions = (): void => {
  mkdirSync(OUT_TABLES, { recursive: true });
  mkdirSync(OUT_ENTRIES, { recursive: true });
  const written = new Set<string>();
  const withSubdivisions = countries.filter((country) => (byCountry.get(country.alpha2) ?? []).length > 0);
  for (const country of withSubdivisions) {
    const records = byCountry.get(country.alpha2)!;
    const types = [...new Set(records.map((record) => record.type).filter((type): type is string => type !== null))].sort(byText);
    const typesJa = types.map((type) => typeWordJa(records.filter((record) => record.type === type)));
    const rows = records.map((record) => {
      const fields = [record.shortCode, record.en, record.ja ?? "", record.type === null ? "" : String(types.indexOf(record.type)), record.parent === null ? "" : record.parent.slice(3), record.reading ?? "", (formerOf.get(record.code) ?? []).map((code) => code.slice(3)).sort(byText).join(" "), (formerNamesOf.get(record.code) ?? []).join(";"), record.aliases.join(";")];
      for (const field of fields) if (/[|\n`\\]|\$\{/.test(field)) throw new Error(`${record.code}: "${field}" cannot be written in a row`);
      while (fields.length > 2 && fields[fields.length - 1] === "") fields.pop();

      return fields.join("|");
    });
    const levels = [...new Set(records.map((record) => record.level))].sort();
    const name = lower(country.alpha2);
    const constant = country.alpha2;
    writeDocumentedFile(
      join(OUT_TABLES, `${name}.data.ts`),
      header(`${country.en} (${country.alpha2}): ${records.length} subdivisions, at level ${levels.join(" and ")}.`, [
        CLDR_XML_SOURCE,
        `${WIKIDATA_SOURCE}: kinds of place${records.some((record) => record.jaFrom === "wikidata") ? ", Japanese names CLDR lacks" : ""}${records.some((record) => record.reading !== null) ? ", readings" : ""}`,
      ]) +
        'import type { SubdivisionTable } from "../../rows";\n\n' +
        `const ${constant}: SubdivisionTable = {\n  country: ${literal(country.alpha2)},\n  types: ${literal(types)},\n  typesJa: ${literal(typesJa)},\n  tags: ${literal(types.map((type) => subdivisionTags(type as SubdivisionType)))},\n  rows: \`${rows.join("\n")}\`,\n};\n\n` +
        `export { ${constant} };\n`,
    );
    writeDocumentedFile(
      join(OUT_ENTRIES, `${name}.ts`),
      [
        "// Generated by scripts/build-data.ts. Do not edit by hand.",
        `// The entry @johnmorrisdotca/kuni/subdivisions/${name}: the ${records.length} subdivisions of ${country.en}, as a list.`,
        "",
        `import { ${constant} } from "../data/subdivisions/${name}.data";`,
        'import { expandSubdivisions } from "../rows";',
        'import type { Subdivision } from "../types";',
        "",
        "/**",
        ` * The subdivisions of ${country.en}, in code order, every level: ${records.length}. Also the default export.`,
        " *",
        " * @example",
        " * ```ts",
        ` * import subdivisions from "@johnmorrisdotca/kuni/subdivisions/${name}";`,
        " *",
        ` * subdivisions.length;    // ${records.length}`,
        ` * subdivisions[0].code;   // ${literal(records[0].code)}`,
        " * ```",
        " */",
        `const SUBDIVISIONS: readonly Subdivision[] = expandSubdivisions(${constant});`,
        "",
        "export default SUBDIVISIONS;",
        "export { SUBDIVISIONS };",
        "",
      ].join("\n"),
    );
    written.add(name);
  }
  // A country that lost its subdivisions loses its files.
  for (const file of readdirSync(OUT_TABLES)) if (file.endsWith(".data.ts") && file !== "index.data.ts" && !written.has(file.slice(0, 2))) rmSync(join(OUT_TABLES, file));
  for (const file of readdirSync(OUT_ENTRIES)) if (file.endsWith(".ts") && !written.has(file.slice(0, 2))) rmSync(join(OUT_ENTRIES, file));

  const names = [...written].sort(byText);
  writeDocumentedFile(
    join(OUT_TABLES, "index.data.ts"),
    header(`Every country's subdivision table (${names.length} countries, ${subdivisions.length} subdivisions), for the /subdivisions entry.`, [CLDR_XML_SOURCE, WIKIDATA_SOURCE]) +
      'import type { SubdivisionTable } from "../../rows";\n' +
      names.map((name) => `import { ${name.toUpperCase()} } from "./${name}.data";`).join("\n") +
      `\n\nconst SUBDIVISION_TABLES: readonly SubdivisionTable[] = [\n${names.map((name) => `  ${name.toUpperCase()},`).join("\n")}\n];\n\nexport { SUBDIVISION_TABLES };\n`,
  );
  writeDocumentedFile(
    join(OUT_DATA, "loaders.data.ts"),
    header(`One dynamic import for each of the ${names.length} countries with subdivisions, so a bundler makes a chunk of each.`, [CLDR_XML_SOURCE]) +
      'import type { Subdivision } from "../types";\n\n' +
      "type Loader = () => Promise<{ SUBDIVISIONS: readonly Subdivision[] }>;\n\n" +
      `const LOADERS: Readonly<Record<string, Loader>> = {\n${names.map((name) => `  ${name}: () => import("../subdivisions/${name}.js"),`).join("\n")}\n};\n\n` +
      "export { LOADERS };\nexport type { Loader };\n",
  );
};

// Where CLDR and Wikidata both have a Japanese name and they are not the same name, for a reader to judge.
// CLDR's name is the one kept, unless the name is overridden (JA_NAME_OVERRIDES), which is listed as resolved.
const writeDisagreements = (): void => {
  const differ = subdivisions.filter((record) => record.jaFrom === "cldr" && record.wikidataJa !== null && key(record.wikidataJa) !== key(record.ja!));
  const compared = subdivisions.filter((record) => record.jaFrom === "cldr" && record.wikidataJa !== null).length;
  const overridden = subdivisions.filter((record) => record.jaFrom === "override");
  const cell = (text: string | null): string => (text === null ? "" : text.replace(/\|/g, "\\|"));
  const lines = [
    "# Japanese names: where CLDR and Wikidata disagree",
    "",
    "Written by `pnpm data` (scripts/build-data.ts); do not edit by hand.",
    "",
    `For ${compared} subdivisions both Unicode CLDR ${versions.cldrNames} and Wikidata (snapshot \`${wikidataFile.path}\`) have a Japanese`,
    `name. For ${differ.length} of them the two are not the same name once case, width, kana and punctuation are folded away. The`,
    "package keeps CLDR's name (after the bracket rule in [name-rules.md](name-rules.md)), except for the overridden names",
    "under Resolved. This list is for a reader of Japanese to judge which is right; most of the differences are a",
    "type word one source adds (州, 県, 地域圏) or a different spelling of a foreign name in katakana.",
    "",
    `## Resolved by an override, ${overridden.length}`,
    "",
    "`JA_NAME_OVERRIDES` in `scripts/data-config.ts` corrects names and supplies missing ones.",
    "The reason or source is beside each entry.",
    "",
    "| Code | English | CLDR | Wikidata | Kept | Why |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const record of overridden) lines.push(`| ${record.code} | ${cell(record.en)} | ${cell(record.cldrJa)} | ${cell(record.wikidataJa)} | ${cell(record.ja)} | ${cell(record.why)} |`);
  lines.push(
    "",
    `## English names corrected, ${Object.keys(EN_NAME_OVERRIDES).length}`,
    "",
    "Every English name is checked against Wikidata's English label for the patterns in `scripts/en-names.ts` (cut short,",
    "an adjective, marks stripped, swapped, a former place's name). These are corrected by `EN_NAME_OVERRIDES`; the build",
    "stops on a name a check points at that is neither corrected nor accepted below.",
    "",
    "| Code | CLDR | Kept | Why |",
    "| --- | --- | --- | --- |",
    ...Object.entries(EN_NAME_OVERRIDES).map(([code, { en, why }]) => `| ${code} | ${cell(namesEn.get(code.replace("-", "").toLowerCase()) ?? null)} | ${cell(en)} | ${cell(why)} |`),
    "",
    `## English names kept although a check points at them, ${Object.keys(EN_NAME_ACCEPTED).length}`,
    "",
    ...Object.entries(EN_NAME_ACCEPTED).map(([code, why]) => `- **${code}**: ${why}`),
    "",
    `## Codes ISO has changed since CLDR's release`,
    "",
    ...Object.entries(CODE_CHANGES.removed).map(([code, why]) => `- **${code}** withdrawn: ${why}`),
    ...Object.entries(CODE_CHANGES.added).map(([code, { en, why }]) => `- **${code}** ${en} added: ${why}`),
  );
  lines.push("", `## For a native reader, ${Object.keys(JA_OPEN_QUESTIONS).length}`, "");
  lines.push("The names below were reviewed by a strong reader of Japanese, not a native one, who left these as open questions.", "");
  for (const [code, question] of Object.entries(JA_OPEN_QUESTIONS)) {
    const record = subdivisions.find((one) => one.code === code);
    if (record === undefined) throw new Error(`JA_OPEN_QUESTIONS names no subdivision: ${code}`);
    lines.push(`- **${code}** ${record.en}, kept as ${record.ja ?? "(none)"}: ${question}`);
  }
  lines.push("");
  for (const [country, records] of groupBy(differ)) {
    const named = countries.find((one) => one.alpha2 === country)!;
    lines.push(`## ${named.en} (${country}), ${records.length}`, "", "| Code | English | CLDR (kept) | Wikidata |", "| --- | --- | --- | --- |");
    for (const record of records) lines.push(`| ${record.code} | ${record.en.replace(/\|/g, "\\|")} | ${record.ja} | ${record.wikidataJa} |`);
    lines.push("");
  }
  mkdirSync(DOCS, { recursive: true });
  writeDocumentedFile(join(DOCS, "disagreements.md"), lines.join("\n"));
};

// The brackets the build took off CLDR's Japanese names, so that the rule can be seen at work.
const writeNameRules = (): void => {
  const stripped = subdivisions.filter((record) => record.cldrJa !== null && stripBracket(record.cldrJa) !== record.cldrJa);
  const lines = [
    "# Japanese names: the bracket rule",
    "",
    "Written by `pnpm data` (scripts/build-data.ts); do not edit by hand.",
    "",
    `Unicode CLDR ${versions.cldrNames} ends ${stripped.length} of its Japanese subdivision names in a bracket that tells the place`,
    "from one of the same name elsewhere: a country (セント・ポール (ドミニカ国)), a direction (江原道 (北)) or a generic word for a",
    "kind of place (バリンゴ (カウンティ)). In one country's list the bracket is noise, so the build takes it off when the",
    "bracket holds a country's Japanese name, a word in `JA_BRACKET_WORDS` or a spelling in `JA_BRACKET_COUNTRY_NAMES`",
    "(`scripts/data-config.ts`). A bracket holding anything else stays, and a test fails while any shipped name ends in one.",
    "A name that is then overridden shows the override in the last column.",
    "",
    "| Code | English | CLDR | Without the bracket | Shipped |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const record of stripped) lines.push(`| ${record.code} | ${record.en.replace(/\|/g, "\\|")} | ${record.cldrJa} | ${stripBracket(record.cldrJa!)} | ${record.ja} |`);
  lines.push("");
  writeDocumentedFile(join(DOCS, "name-rules.md"), lines.join("\n"));
};

const groupBy = (records: SubdivisionRecord[]): [string, SubdivisionRecord[]][] => {
  const groups = new Map<string, SubdivisionRecord[]>();
  for (const record of records) groups.set(record.country, [...(groups.get(record.country) ?? []), record]);

  return [...groups.entries()].sort((a, b) => byText(a[0], b[0]));
};

// ----- The report ---------------------------------------------------------------------------------------

const gaps = (): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const [country, records] of groupBy(subdivisions.filter((record) => record.ja === null))) out[country] = records.map((record) => record.code);

  return out;
};

const report = (): void => {
  const first = subdivisions.filter((record) => record.level === 1);
  const count = (records: SubdivisionRecord[], test: (record: SubdivisionRecord) => boolean): number => records.filter(test).length;
  const summary = [
    `Countries: ${countries.length} (${count(subdivisions, () => false) + countries.filter((country) => country.kind === "iso").length} ISO, ${countries.filter((country) => country.kind === "user").length} user-assigned)`,
    `Countries with subdivisions: ${byCountry.size}`,
    `Subdivisions: ${subdivisions.length} (level 1: ${first.length}, level 2: ${count(subdivisions, (record) => record.level === 2)}, level 3: ${count(subdivisions, (record) => record.level === 3)})`,
    `Japanese names, level 1: ${count(first, (record) => record.ja !== null)} of ${first.length} (CLDR ${count(first, (record) => record.jaFrom === "cldr")}, overrides ${count(first, (record) => record.jaFrom === "override")}, Wikidata ${count(first, (record) => record.jaFrom === "wikidata")})`,
    `Japanese names, all levels: ${count(subdivisions, (record) => record.ja !== null)} of ${subdivisions.length} (CLDR ${count(subdivisions, (record) => record.jaFrom === "cldr")}, overrides ${count(subdivisions, (record) => record.jaFrom === "override")}, Wikidata ${count(subdivisions, (record) => record.jaFrom === "wikidata")})`,
    `Kinds of place known: ${count(subdivisions, (record) => record.type !== null)} of ${subdivisions.length}`,
    `Country readings: ${countries.filter((country) => country.reading !== null).length}; kanji names without one: ${countries.filter((country) => HAN.test(country.ja) && country.reading === null).map((country) => `${country.alpha2} ${country.ja}`).join(", ") || "none"}`,
    `Regular CLDR codes not reached through the containment tree: ${notReached.length}${notReached.length > 0 ? ` (${notReached.join(", ")})` : ""}`,
  ];
  console.log(summary.join("\n"));
  const lines = ["# Subdivisions without a Japanese name", "", "Written by `pnpm data:report`; do not edit by hand.", "", ...summary.map((line) => `- ${line}`), ""];
  lines.push("These have `name.ja` set to `null` because the pinned sources give no usable Japanese name and no override supplies one.", "");
  for (const [country, records] of groupBy(subdivisions.filter((record) => record.ja === null))) {
    const named = countries.find((one) => one.alpha2 === country)!;
    lines.push(`## ${named.en} (${country}), ${records.length}`, "");
    for (const record of records) lines.push(`- ${record.code} ${record.en} (level ${record.level})`);
    lines.push("");
  }
  writeDocumentedFile(join(DOCS, "ja-gaps.md"), lines.join("\n"));
  const types = new Map<string, Map<string, number>>();
  for (const record of first) {
    const kinds = types.get(record.country) ?? new Map<string, number>();
    kinds.set(record.type ?? "(none)", (kinds.get(record.type ?? "(none)") ?? 0) + 1);
    types.set(record.country, kinds);
  }
  if (args.includes("--types")) for (const [country, kinds] of types) console.log(country, [...kinds].map(([kind, n]) => `${kind} ${n}`).join(", "));
  if (ACCEPT) {
    writeDocumentedFile(EXPECTED_GAPS, `${JSON.stringify(gaps(), null, 2)}\n`);
    console.log(`Wrote ${EXPECTED_GAPS}`);
  }
};

if (REPORT) {
  report();
} else {
  mkdirSync(OUT_DATA, { recursive: true });
  writeCountries();
  writePlaceTags();
  writeSubdivisions();
  writeDisagreements();
  writeNameRules();
  writeFacts();
  writeCapitals();
  writeSubdivisionFacts();
  writeGroupings();
  writeWithdrawn();
  writeReserved();
  writeCities();
  writeTrivia();
  console.log(`Wrote ${countries.length} countries and ${subdivisions.length} subdivisions of ${byCountry.size} countries.`);
}
