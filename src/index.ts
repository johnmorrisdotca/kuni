// Kuni 国: every country, with ISO 3166 codes and names in English and Japanese, and lookups by code or by
// what somebody typed. The main entry carries the countries; a country's subdivisions are in
// @johnmorrisdotca/kuni/subdivisions/<code> (one country), /subdivisions (all) and /load (on demand).
//
// Every lookup is pure and locale-free: no Intl, no network, the same answer on a server and in a browser.

import { COUNTRY_TAG_GROUPS } from "./data/place-tags.data";
import type { PlaceTagId } from "./tags";
import { COUNTRY_CODES, isCountryCode } from "./codes";
import type { CountryCode } from "./codes";
import { CONTINENT_NAMES, CONTINENT_READINGS, COUNTRY_ROWS, STATUS_ROWS, STATUS_TYPES, SUBREGION_NAMES } from "./data/countries.data";
import { fold, foldKana, foldKey } from "./fold";
import { expandCountry, expandStandings } from "./rows";
import { CONTINENTS, COUNTRY_STATUSES, LANGUAGES } from "./types";
import type { Continent, Country, CountryStatus, Language } from "./types";
import { VERSION } from "./version";

/** The order `countries()` lists them in: "code" (alpha-2), "en" (by English name) or "ja" (by Japanese name, in kana).
 *
 * @example
 * ```ts
 * import type { CountryOrder } from "@johnmorrisdotca/kuni";
 *
 * const value: CountryOrder = "code";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type CountryOrder = "code" | "en" | "ja";

/** What `countries()` may be asked.
 *
 * @example
 * ```ts
 * import type { CountriesOptions } from "@johnmorrisdotca/kuni";
 *
 * const value: CountriesOptions = {order:"ja",status:"un-member"};
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface CountriesOptions {
  /** "code" (the default) is alpha-2 order; "en" and "ja" are by name, as `countries` says. */
  order?: CountryOrder;
  /** Only the countries of this status: "un-member" for the 193 members of the United Nations, "territory" and so on. */
  status?: CountryStatus;
}

/** What `countryName()` may be asked.
 *
 * @example
 * ```ts
 * import type { CountryNameOptions } from "@johnmorrisdotca/kuni";
 *
 * const value: CountryNameOptions = {short:true};
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface CountryNameOptions {
  /** The short form where CLDR has one ("UK", アメリカ), the full name otherwise. */
  short?: boolean;
}

interface Tables {
  list: readonly Country[];
  byCode: ReadonlyMap<string, Country>;
  byName: ReadonlyMap<string, Country>;
  ordered: Map<string, readonly Country[]>;
}

const LEADING_THE = /^the /;

// Freezes an object and everything in it, so that one caller cannot change what the next one is given.
const deepFreeze = <T>(value: T): T => {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }

  return value;
};

// Built on first use rather than when the module loads, so importing the entry costs nothing until it is asked.
let tables: Tables | null = null;

const build = (): Tables => {
  const standings = expandStandings(STATUS_ROWS, STATUS_TYPES);
  const tags = new Map<string, readonly PlaceTagId[]>();
  for (const [codes, kinds] of COUNTRY_TAG_GROUPS) for (const code of codes.split(" ")) tags.set(code, kinds);
  const list = deepFreeze(COUNTRY_ROWS.map((row) => expandCountry(row, tags.get(row[0])!, standings.get(row[0]))));
  const byCode = new Map<string, Country>();
  const byName = new Map<string, Country>();
  for (const country of list) {
    byCode.set(country.alpha2, country);
    byCode.set(country.alpha3, country);
    byCode.set(country.numeric, country);
  }
  for (const country of list) {
    const names = [
      country.name.en,
      country.name.ja,
      country.name.local,
      country.shortName?.en,
      country.shortName?.ja,
      country.reading,
      ...(country.aliases ?? []),
    ];
    for (const name of names) if (name !== undefined) byName.set(foldKey(name), country);
  }

  return { list, byCode, byName, ordered: new Map([["code", list]]) };
};

const getTables = (): Tables => {
  if (tables === null) tables = build();

  return tables;
};

/**
 * One country by its code.
 *
 * @param code - Alpha-2 ("JP", "jp"), alpha-3 ("JPN") or numeric ("392").
 * @returns The country, frozen; `null` for anything that is not one of the 250 codes.
 * @example
 * ```ts
 * import { country } from "@johnmorrisdotca/kuni";
 *
 * console.log(country("JP")?.name.en);     // "Japan"
 * console.log(country("jpn")?.alpha2);     // "JP"
 * console.log(country("392")?.name.ja);    // "日本"
 * console.log(country("JP")?.capital);     // { "en": "Tokyo", "ja": "東京" }
 * console.log(country("XX"));              // null
 * ```
 */
const country = (code: string): Country | null => {
  if (typeof code !== "string") return null;

  return getTables().byCode.get(code.trim().toUpperCase()) ?? null;
};

// The plain code-unit order of two strings: the same everywhere, which a locale's collation is not.
const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Every country: the 249 ISO 3166-1 codes and Kosovo (XK). `order: "en"` sorts by the English name folded
 * (accents and case set aside); `order: "ja"` by the Japanese name in kana, its reading where it is written in
 * kanji, in plain kana order (not a full Japanese collation). `status` keeps only the countries of one status:
 * "un-member" is the 193 members of the United Nations, and with the two of "un-observer" the 195 that lists of
 * the world's countries count.
 *
 * @param options - `order`: "code" (the default), "en" or "ja"; `status`: one of `COUNTRY_STATUSES`.
 * @returns The 250 countries, or those of the status asked for, the list and its objects frozen and shared.
 * @example
 * ```ts
 * import { countries } from "@johnmorrisdotca/kuni";
 *
 * console.log(countries().length);                          // 250
 * console.log(countries({ order: "en" })[0].name.en);       // "Afghanistan"
 * console.log(countries({ order: "ja" })[0].name.ja);       // "アイスランド"
 * console.log(countries({ status: "un-member" }).length);   // 193
 * console.log(countries({ status: "special-region" }).map((one) => one.alpha2)); // ["HK", "MO"]
 * ```
 */
const countries = (options: CountriesOptions = {}): readonly Country[] => {
  const order = options.order ?? "code";
  const { status } = options;
  const { list, ordered } = getTables();
  const key = status === undefined ? order : `${order} ${status}`;
  const found = ordered.get(key);
  if (found !== undefined) return found;
  const sortKey = (one: Country): string => (order === "ja" ? fold(one.reading ?? one.name.ja) : fold(one.name.en));
  const kept = status === undefined ? [...list] : list.filter((one) => one.status === status);
  const sorted = Object.freeze(order === "code" ? kept : kept.sort((a, b) => compare(sortKey(a), sortKey(b)) || compare(a.alpha2, b.alpha2)));
  ordered.set(key, sorted);

  return sorted;
};

/**
 * The places that belong to a state: every country code whose `sovereign` is that state, in alpha-2 order.
 *
 * @param code - The state's code: alpha-2 ("GB", "gb"), alpha-3 ("GBR") or numeric ("826").
 * @returns The places, frozen; an empty list for a state with none and for anything that is not a country code.
 * @example
 * ```ts
 * import { dependenciesOf } from "@johnmorrisdotca/kuni";
 *
 * console.log(dependenciesOf("DK").map((one) => one.alpha2)); // ["FO", "GL"]
 * console.log(dependenciesOf("GB").length);                   // 15
 * console.log(dependenciesOf("JP").length);                   // 0
 * ```
 */
const dependenciesOf = (code: string): readonly Country[] => {
  const state = country(code);

  return Object.freeze(state === null ? [] : getTables().list.filter((one) => one.sovereign === state.alpha2));
};

/**
 * A country from what somebody typed: its name or short name in English or Japanese ("Germany", ドイツ, どいつ),
 * its own name ("Deutschland"), a name it is also known by ("Holland", "UK", 米国), or a code. Case, accents,
 * width, kana and punctuation do not matter.
 *
 * @param text - What was typed.
 * @returns The country, frozen; `null` when nothing matches, never a near miss.
 * @example
 * ```ts
 * import { countryByName } from "@johnmorrisdotca/kuni";
 *
 * console.log(countryByName("ドイツ")?.alpha2);          // "DE"
 * console.log(countryByName("Holland")?.name.ja);        // "オランダ"
 * console.log(countryByName("ＵＳＡ")?.alpha2);           // "US"
 * console.log(countryByName("cote d'ivoire")?.alpha2);   // "CI"
 * console.log(countryByName("Narnia"));                  // null
 * ```
 */
const countryByName = (text: string): Country | null => {
  if (typeof text !== "string") return null;
  const { byName } = getTables();
  const folded = fold(text);
  if (folded === "") return null;
  const found = byName.get(folded.replace(/ /g, "")) ?? byName.get(folded.replace(LEADING_THE, "").replace(/ /g, ""));
  if (found !== undefined) return found;

  return /^[a-z]{2,3}$|^\d{3}$/.test(folded) ? country(folded) : null;
};

/**
 * A country's name in English or Japanese.
 *
 * @param code - Any code `country()` takes.
 * @param language - "en" (the default) or "ja".
 * @param options - `short: true` for the short form where CLDR has one ("UK", アメリカ).
 * @returns The name; `null` for a code that is not a country, or a language that is not one of the two.
 * @example
 * ```ts
 * import { countryName } from "@johnmorrisdotca/kuni";
 *
 * console.log(countryName("US"));                         // "United States"
 * console.log(countryName("US", "ja", { short: true }));  // "アメリカ"
 * console.log(countryName("GB", "en", { short: true }));  // "UK"
 * console.log(countryName("XX"));                         // null
 * ```
 */
const countryName = (code: string, language: Language = "en", options: CountryNameOptions = {}): string | null => {
  const found = country(code);
  if (found === null || !(LANGUAGES as readonly string[]).includes(language)) return null;

  return (options.short === true ? found.shortName?.[language] : undefined) ?? found.name[language];
};

/**
 * The flag of a country as an emoji: two regional-indicator letters, which most systems draw as the flag and some
 * (Windows) as the two letters. Write the country's name beside it.
 *
 * @param code - Any code `country()` takes.
 * @returns The emoji; `null` for a code that is not a country.
 * @example
 * ```ts
 * import { flag } from "@johnmorrisdotca/kuni";
 *
 * console.log(flag("JP"));   // "🇯🇵"
 * console.log(flag("XX"));   // null
 * ```
 */
const flag = (code: string): string | null => country(code)?.flag ?? null;

/**
 * A continent's name, from CLDR.
 *
 * @param continent - One of the seven two-letter continents.
 * @param language - "en" (the default) or "ja".
 * @returns The name; `null` for anything that is not one of the seven.
 * @example
 * ```ts
 * import { continentName } from "@johnmorrisdotca/kuni";
 *
 * console.log(continentName("AS"));         // "Asia"
 * console.log(continentName("AS", "ja"));   // "アジア"
 * ```
 */
const continentName = (continent: Continent, language: Language = "en"): string | null => {
  if (!(CONTINENTS as readonly string[]).includes(continent)) return null;

  return CONTINENT_NAMES[continent]?.[language === "ja" ? 1 : 0] ?? null;
};

/**
 * A continent's Japanese name in hiragana, for sorting in Japanese order as `Country.reading` does a country: the name
 * itself where it is written in kana, else its reading (南極, なんきょく). It keeps the long-vowel mark (よーろっぱ), so
 * sort with a collator for Japanese ("ja"), not by code point.
 *
 * @param continent - One of the seven two-letter continents.
 * @returns The reading; `null` for anything that is not one of the seven.
 * @example
 * ```ts
 * import { continentReading } from "@johnmorrisdotca/kuni";
 *
 * console.log(continentReading("AN"));   // "なんきょく"
 * console.log(continentReading("AS"));   // "あじあ"
 * ```
 */
const continentReading = (continent: Continent): string | null =>
  (CONTINENTS as readonly string[]).includes(continent) ? (CONTINENT_READINGS[continent] ?? null) : null;

/**
 * A UN M49 subregion's name, from CLDR.
 *
 * @param subregion - Three digits, as `Country.subregion` gives it: "030".
 * @param language - "en" (the default) or "ja".
 * @returns The name; `null` for a code no country is in.
 * @example
 * ```ts
 * import { subregionName } from "@johnmorrisdotca/kuni";
 *
 * console.log(subregionName("030"));         // "Eastern Asia"
 * console.log(subregionName("030", "ja"));   // "東アジア"
 * ```
 */
const subregionName = (subregion: string, language: Language = "en"): string | null =>
  SUBREGION_NAMES[subregion]?.[language === "ja" ? 1 : 0] ?? null;

export {
  CONTINENTS,
  continentName,
  continentReading,
  countries,
  country,
  countryByName,
  countryName,
  COUNTRY_CODES,
  COUNTRY_STATUSES,
  dependenciesOf,
  flag,
  fold,
  foldKana,
  isCountryCode,
  LANGUAGES,
  subregionName,
  VERSION,
};
export type { Continent, CountriesOptions, Country, CountryCode, CountryNameOptions, CountryOrder, CountryStatus, Language };
export type { Subdivision, SubdivisionType } from "./types";
