// The entry @johnmorrisdotca/kuni/places: the questions a place chooser asks, as pure functions over kuni's data. Which
// countries are on a continent (from the groupings), and what a person's text finds among countries and cities, in English,
// Japanese or the place's own language, or by a kind of place. It draws nothing.

import { citiesOf, citySet, loadCities } from "./cities";
import { rankingPopulation } from "./rank";
import type { City, CityTier } from "./cities";
import { CONTINENTS } from "./types";
import type { Continent, Country, Subdivision } from "./types";
import { country, countries } from "./index";
import { facts } from "./facts";
import { fold } from "./fold";
import { startKey } from "./city-start";
import type { CityName } from "./city-rows";
import { CITY_NAME_LOADERS, CITY_START_LOADERS } from "./data/city-start-loaders.data";
import { groupings, membersOf } from "./groupings";
import type { Grouping } from "./groupings";
import { loadSubdivisions } from "./load";
import type { ReservedPlace } from "./reserved";
import type { WithdrawnCountry } from "./withdrawn";
import { CITY_TAGS, COUNTRY_TAG_GROUPS, GROUPING_TAGS, RESERVED_TAGS, SUBDIVISION_TAG_IDS, WITHDRAWN_TAGS } from "./data/place-tags.data";
import { TAGS, TAG_LANGUAGES } from "./tags";
import type { PlaceTagId } from "./tags";

/**
 * A continent as the groupings name it.
 *
 * @example
 * ```ts
 * import type { PlaceContinent } from "@johnmorrisdotca/kuni/places";
 *
 * const value: PlaceContinent | null = null;
 * console.log(value);
 * ```
 */
interface PlaceContinent {
  /** "AF", "AN", "AS", "EU", "NA", "OC" or "SA". */
  code: Continent;
  /** Its name in English and in Japanese. */
  name: { en: string; ja: string };
}

/**
 * The seven continents, from kuni's groupings, in the groupings' order: the first choice of a place chooser.
 *
 * @returns The continents, frozen: each with its code and its name in English and Japanese.
 * @example
 * ```ts
 * import { continents } from "@johnmorrisdotca/kuni/places";
 *
 * console.log(continents().length);                       // 7
 * console.log(continents().map((one) => one.code).join(" ")); // "AF AN AS EU NA OC SA"
 * console.log(continents().find((one) => one.code === "AS")?.name.ja); // "アジア"
 * ```
 */
const continents = (): readonly PlaceContinent[] =>
  Object.freeze(
    groupings({ kind: "continent" }).map((one) =>
      Object.freeze({ code: one.id.slice("continent-".length).toUpperCase() as Continent, name: Object.freeze({ en: one.name.en, ja: one.name.ja ?? one.name.en }) }),
    ),
  );

/**
 * The countries of a continent, from kuni's groupings (the seven continents), in alpha-2 order.
 *
 * @param continent - "AF", "AN", "AS", "EU", "NA", "OC" or "SA", in either case.
 * @returns The countries, frozen; an empty list for a code that is not a continent.
 * @example
 * ```ts
 * import { countriesOf } from "@johnmorrisdotca/kuni/places";
 *
 * console.log(countriesOf("OC").map((one) => one.alpha2).includes("AU")); // true
 * console.log(countriesOf("eu").some((one) => one.alpha2 === "FR"));       // true
 * console.log(countriesOf("XX").length);                                   // 0
 * ```
 */
const countriesOf = (continent: string): readonly Country[] => {
  const code = typeof continent === "string" ? continent.trim().toUpperCase() : "";
  if (!(CONTINENTS as readonly string[]).includes(code as Continent)) return Object.freeze([]);
  const members = membersOf(`continent-${code.toLowerCase()}`) ?? [];

  return Object.freeze(members.flatMap((alpha2) => country(alpha2) ?? []).sort((a, b) => (a.alpha2 < b.alpha2 ? -1 : 1)));
};

/**
 * One result of `searchPlaces`, with its record and matching label.
 *
 * @example
 * ```ts
 * import type { PlaceHit } from "@johnmorrisdotca/kuni/places";
 *
 * const value: PlaceHit | null = null;
 * console.log(value);
 * ```
 */
type PlaceHit = {
  /** The name in the language asked for, English where there is none. */
  label: string;
  /** The record's kind tags, including broader tags. */
  tags: readonly PlaceTagId[];
} & (
  | { kind: "country"; country: Country }
  | { kind: "city"; city: City }
  | { kind: "subdivision"; subdivision: Subdivision }
  | { kind: "withdrawn"; withdrawn: WithdrawnCountry }
  | { kind: "reserved"; reserved: ReservedPlace }
  | { kind: "grouping"; grouping: Grouping }
);

/**
 * A record kind available in the place catalogue.
 *
 * @example
 * ```ts
 * import { searchPlaces, type PlaceKind } from "@johnmorrisdotca/kuni/places";
 *
 * const kinds: PlaceKind[] = ["grouping"];
 * console.log((await searchPlaces("European Union", { kinds }))[0].kind); // "grouping"
 * ```
 */
type PlaceKind = PlaceHit["kind"];

/**
 * What `searchPlaces` may be asked.
 *
 * @example
 * ```ts
 * import type { SearchPlacesOptions } from "@johnmorrisdotca/kuni/places";
 *
 * const value: SearchPlacesOptions = { lang: "ja", limit: 5 };
 * console.log(Object.keys(value).join(" "));
 * ```
 */
interface SearchPlacesOptions {
  /** The language of each hit's `label`: "en" (the default) or "ja". The search itself is over every name. */
  lang?: "en" | "ja";
  /** The most hits to return; 20 by default, at most 100. */
  limit?: number;
  /** The tiers of cities to search: the capitals, the cities of a million or more and of 100,000 or more by default. `"15k"` fetches every country's file. */
  tiers?: readonly CityTier[];
  /** Search one country’s cities (every tier) and, when selected by kind or tag, its subdivisions. */
  country?: string;
  /** Search these record kinds. Defaults to countries and cities, plus the kinds named by a tag phrase or filter. */
  kinds?: readonly PlaceKind[];
  /** Keep records with any of these tag IDs. With blank text, browse the selected tags. */
  tag?: PlaceTagId | readonly PlaceTagId[];
  /**
   * "anywhere" (the default) finds the text anywhere in a name. "start" finds it only at the start of a name or of a
   * word in it (New York for "york"), and so fetches only the part of the capitals and of the 100k tier that
   * holds such names for name queries. A tag phrase can load the tiers that contain its matches.
   */
  match?: "anywhere" | "start";
}

const LIMIT = 20;
const DEFAULT_TIERS: readonly CityTier[] = Object.freeze(["capitals", "1m", "100k"] as const);

// Index the tag vocabulary once so each query can look up a folded phrase directly.
const TAG_SEARCH_TERMS = new Map<string, Set<PlaceTagId>>();
for (const tag of TAGS) {
  const terms = [tag.id, tag.reading, ...TAG_LANGUAGES.flatMap((lang) => [tag[lang], ...tag.search[lang]])];
  for (const term of terms) {
    const key = fold(term);
    const ids = TAG_SEARCH_TERMS.get(key) ?? new Set<PlaceTagId>();
    ids.add(tag.id);
    TAG_SEARCH_TERMS.set(key, ids);
  }
}

/**
 * Resolve a whole tag phrase using the same rules as place search.
 *
 * @param text - A tag ID, name, reading or search term.
 * @returns The matching tag IDs, in vocabulary order.
 * @example
 * ```ts
 * import { placeTagsMatching } from "@johnmorrisdotca/kuni/places";
 * console.log(placeTagsMatching("island countries")[0]); // "island-country"
 * ```
 */
const placeTagsMatching = (text: string): readonly PlaceTagId[] =>
  [...(TAG_SEARCH_TERMS.get(fold(text)) ?? [])];

const KIND_TAGS: Record<PlaceKind, ReadonlySet<PlaceTagId>> = {
  country: new Set(COUNTRY_TAG_GROUPS.flatMap(([, tags]) => [...tags])),
  city: new Set(CITY_TAGS.flat()),
  subdivision: new Set(SUBDIVISION_TAG_IDS),
  withdrawn: new Set(WITHDRAWN_TAGS),
  reserved: new Set(Object.values(RESERVED_TAGS).flat()),
  grouping: new Set(Object.values(GROUPING_TAGS).flat()),
};

interface ScoredPlace {
  hit: PlaceHit;
  score: number;
  population: number;
  length: number;
  level: number;
}

// A record's names folded, kept: folding every city's names again at each letter typed is most of a search.
const foldedNames = new WeakMap<object, readonly string[]>();
const foldedOf = (record: object, names: readonly (string | null | undefined)[]): readonly string[] => {
  let folded = foldedNames.get(record);
  if (folded === undefined) {
    folded = names.flatMap((name) => (name ? [fold(name)] : []));
    foldedNames.set(record, folded);
  }

  return folded;
};

const matchingPlaces = async (text: string, options: SearchPlacesOptions, browse: boolean): Promise<ScoredPlace[]> => {
  const typed = typeof text === "string" ? text.trim() : "";
  const wanted = fold(typed);
  if (wanted === "" && typed !== "") return [];
  const queryTags = TAG_SEARCH_TERMS.get(wanted);
  const filter = typeof options.tag === "string" ? [options.tag] : options.tag;
  if (wanted === "" && !browse && filter === undefined) return [];
  const lang = options.lang === "ja" ? "ja" : "en";
  const inCountry = typeof options.country === "string" ? options.country : null;
  const fromStart = options.match === "start";
  const kinds = (options.kinds ?? (Object.keys(KIND_TAGS) as PlaceKind[])).filter((kind) => {
    if (inCountry !== null && kind !== "city" && kind !== "subdivision") return false;
    if (!Object.hasOwn(KIND_TAGS, kind)) return false;
    const tags = KIND_TAGS[kind];
    if ((filter !== undefined && !filter.some((id) => tags.has(id)))) return false;
    return options.kinds !== undefined || filter !== undefined || (browse && wanted === "")
      || kind === "country" || kind === "city" || [...(queryTags ?? [])].some((id) => tags.has(id));
  });
  const label = (names: { en: string; ja?: string | null }): string => names[lang] ?? names.en;
  const scored: ScoredPlace[] = [];
  const consider = (hit: PlaceHit, names: readonly (string | null | undefined)[], population = 0, level = 0): void => {
    if (filter !== undefined && !hit.tags.some((id) => filter.includes(id))) return;
    const tagged = hit.tags.some((id) => queryTags?.has(id));
    let score = wanted === "" || tagged ? 1 : Infinity;
    let length = 0;
    if (wanted !== "") {
      // The record is the hit's own: hit.country, hit.city and so on.
      for (const folded of foldedOf((hit as unknown as Record<PlaceKind, object>)[hit.kind], names)) {
        const at = folded.indexOf(wanted);
        if (at < 0) continue;
        const here = folded === wanted ? 0 : at === 0 ? 2 : folded.includes(` ${wanted}`) ? 3 : 4;
        if (here < score || (here === score && folded.length < length)) {
          score = here;
          length = folded.length;
        }
      }
    }
    if (score === Infinity || (fromStart && score === 4)) return;
    scored.push({ hit, score, population, length, level });
  };

  if (kinds.includes("country")) {
    for (const one of countries()) {
      consider({ kind: "country", label: label(one.name), tags: one.tags, country: one },
        [one.name.en, one.name.ja, one.reading, one.name.local, one.alpha2, one.alpha3], facts(one.alpha2)?.population ?? 0);
    }
  }

  if (kinds.includes("city")) {
    const matchingCityTag = [...(queryTags ?? [])].some((id) => KIND_TAGS.city.has(id));
    const capitalOnly = [filter, queryTags].some((ids) => {
      const cityTags = [...(ids ?? [])].filter((id) => KIND_TAGS.city.has(id));
      return cityTags.length > 0 && !cityTags.includes("city");
    });
    // The capitals tier includes every capital. Keep the usual name shards for the other tiers when possible.
    const tierCities = async (tier: CityTier): Promise<readonly City[]> => {
      const full = wanted === "" || !fromStart || (matchingCityTag && (options.tiers !== undefined || !capitalOnly || tier === "capitals"));
      if (!full && (tier === "capitals" || tier === "100k")) {
        const key = startKey(wanted);
        const load = key === null ? undefined : CITY_START_LOADERS[tier][key];
        return load === undefined ? [] : (await load()).CITIES;
      }
      return (await loadCities(tier)).cities;
    };
    const tiers = wanted === "" && capitalOnly && options.tiers === undefined ? ["capitals"] as const : options.tiers ?? DEFAULT_TIERS;
    const cities = inCountry !== null
      ? (await citiesOf(inCountry)) ?? []
      : citySet(...(await Promise.all(tiers.map(tierCities)))).cities;

    for (const city of cities) {
      consider({ kind: "city", label: label(city.name), tags: city.tags, city },
        [city.name.en, city.name.ja, city.name.jaReading, city.name.native], rankingPopulation(city));
    }
  }

  if (kinds.includes("subdivision")) {
    const list = inCountry !== null
      ? (await loadSubdivisions(inCountry)) ?? []
      : (await import("./subdivisions.js")).allSubdivisions();
    for (const subdivision of list) {
      consider({ kind: "subdivision", label: label(subdivision.name), tags: subdivision.tags, subdivision },
        [subdivision.name.en, subdivision.name.ja, subdivision.reading, subdivision.code, ...(subdivision.aliases ?? []), ...(subdivision.formerNames ?? [])], 0, subdivision.level);
    }
  }
  if (kinds.includes("withdrawn")) {
    for (const one of (await import("./withdrawn.js")).withdrawnCountries()) {
      consider({ kind: "withdrawn", label: label(one.name), tags: one.tags, withdrawn: one }, [one.name.en, one.name.ja, one.code, one.alpha2, one.alpha3]);
    }
  }
  if (kinds.includes("reserved")) {
    for (const reserved of (await import("./reserved.js")).reservedPlaces()) {
      consider({ kind: "reserved", label: label(reserved.name), tags: reserved.tags, reserved }, [reserved.name.en, reserved.name.ja, reserved.id, reserved.code, reserved.alpha3]);
    }
  }
  if (kinds.includes("grouping")) {
    for (const grouping of groupings()) {
      consider({ kind: "grouping", label: label(grouping.name), tags: grouping.tags, grouping },
        [grouping.name.en, grouping.name.ja, grouping.shortName?.en, grouping.shortName?.ja, grouping.reading, grouping.id]);
    }
  }

  return scored;
};

/**
 * Find places by name, code or tag. Names use the existing case, accent, width and kana folding.
 * A tag phrase can be an ID, a name, a Japanese reading or a synonym in any catalogue language.
 * Exact names and codes come first. Kind matches rank by population or subdivision level, then catalogue order.
 *
 * @param text - A name, code or tag phrase. Blank text browses with a tag filter.
 * @param options - Label language, result limit, kinds, tags and city loading options.
 * @returns The matching places, best first.
 * @example
 * ```ts
 * import { searchPlaces } from "@johnmorrisdotca/kuni/places";
 *
 * const found = await searchPlaces("paris");
 * console.log(found[0].kind); // "city"
 * console.log((await searchPlaces("national capitals"))[0].tags.includes("national-capital")); // true
 * ```
 */
const searchPlaces = async (text: string, options: SearchPlacesOptions = {}): Promise<PlaceHit[]> => {
  const limit = Number.isFinite(options.limit) ? Math.max(1, Math.min(100, Math.floor(options.limit!))) : LIMIT;
  const scored = await matchingPlaces(text, options, false);
  scored.sort((a, b) => a.score - b.score || b.population - a.population || a.level - b.level || a.length - b.length);
  return scored.slice(0, limit).map((one) => one.hit);
};

/**
 * Counts before the search result limit is applied.
 *
 * @example
 * ```ts
 * import { placeFacets, type PlaceFacets } from "@johnmorrisdotca/kuni/places";
 *
 * const japan: PlaceFacets = await placeFacets("", { country: "JP", tag: "prefecture" });
 * console.log(japan.tags.prefecture); // 47
 * ```
 */
interface PlaceFacets {
  /** Number of matching catalogue records. */
  total: number;
  /** Counts of each tag, including parent tags. A record contributes once to each of its tags. */
  tags: Readonly<Record<PlaceTagId, number>>;
}

/**
 * Count matching places by tag before taking the first results. With no query, count the selected catalogue.
 *
 * @param text - The optional search phrase.
 * @param options - The same filters as `searchPlaces`.
 * @returns The total and counts per tag.
 * @example
 * ```ts
 * import { placeFacets } from "@johnmorrisdotca/kuni/places";
 * console.log((await placeFacets("", { country: "JP", tag: "prefecture" })).total); // 47
 * ```
 */
const placeFacets = async (text = "", options: SearchPlacesOptions = {}): Promise<PlaceFacets> => {
  const found = await matchingPlaces(text, options, true);
  const tags = Object.fromEntries(TAGS.map(({ id }) => [id, 0])) as Record<PlaceTagId, number>;
  for (const { hit } of found) for (const id of hit.tags) tags[id] += 1;
  return { total: found.length, tags: Object.freeze(tags) };
};

/**
 * A country's light list of city IDs, names and tags (a third to a half of the country's full file),
 * in the order of `citiesOf`, with `major` for the country's capital and its first twenty cities. The
 * rest of a city is one `cityById` away.
 *
 * @param code - An ISO 3166-1 alpha-2 code, any case.
 * @returns The list, or `null` for a code with no cities.
 * @example
 * ```ts
 * import { cityNamesOf } from "@johnmorrisdotca/kuni/places";
 *
 * const japan = await cityNamesOf("JP");
 * console.log(japan?.[0].name.en);                          // "Tokyo"
 * console.log(japan?.filter((one) => one.major).length);   // 20
 * ```
 */
const cityNamesOf = async (code: string): Promise<readonly CityName[] | null> => {
  const key = typeof code === "string" ? code.trim().toLowerCase() : "";
  const load = /^[a-z]{2}$/.test(key) ? CITY_NAME_LOADERS[key] : undefined;

  return load === undefined ? null : (await load()).CITY_NAMES;
};

export { cityNamesOf, continents, countriesOf, placeFacets, placeTagsMatching, searchPlaces, TAGS };
export type { CityName, PlaceContinent, PlaceFacets, PlaceHit, PlaceKind, SearchPlacesOptions };
export type { PlaceTag, PlaceTagId } from "./tags";
