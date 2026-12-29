// The shapes of the data and the lists shared with scripts/build-data.ts.

import type { PlaceTagId } from "./tags.ts";

/**
 * The seven continents, as two letters: Africa, Antarctica, Asia, Europe, North America, Oceania, South America.
 *
 * @example
 * ```ts
 * import { CONTINENTS, continentName } from "@johnmorrisdotca/kuni";
 *
 * console.log(CONTINENTS.length); // 7
 * console.log(CONTINENTS.map((one) => continentName(one, "ja"))[0]); // "アフリカ"
 * ```
 */
const CONTINENTS = ["AF", "AN", "AS", "EU", "NA", "OC", "SA"] as const;

/**
 * The kinds of subdivision, in kebab case. Most are read from what Wikidata says each place is an instance
 * of; Japan's four come from the last character of the prefecture's name.
 *
 * @example
 * ```ts
 * import { SUBDIVISION_TYPES } from "@johnmorrisdotca/kuni/subdivisions";
 *
 * console.log(SUBDIVISION_TYPES.includes("prefecture")); // true
 * ```
 */
const SUBDIVISION_TYPES = [
  "atoll",
  "autonomous-community",
  "autonomous-region",
  "borough",
  "canton",
  "capital-district",
  "circuit",
  "city",
  "council-area",
  "country",
  "county",
  "department",
  "district",
  "division",
  "emirate",
  "governorate",
  "island",
  "krai",
  "metropolis",
  "municipality",
  "oblast",
  "parish",
  "prefecture",
  "principal-area",
  "province",
  "quarter",
  "region",
  "republic",
  "special-administrative-region",
  "state",
  "territory",
  "unitary-authority",
  "urban-prefecture",
  "voivodeship",
  "zone",
] as const;

/**
 * The two languages every name is kept in.
 *
 * @example
 * ```ts
 * import { LANGUAGES } from "@johnmorrisdotca/kuni";
 *
 * console.log(LANGUAGES); // ["en", "ja"]
 * ```
 */
const LANGUAGES = ["en", "ja"] as const;

/**
 * What a holder of a country code is, in kebab case: a member of the United Nations, a non-member observer state
 * there, a territory of another state, a special administrative region, a place whose sovereignty is disputed, or
 * a place where nobody lives for good.
 *
 * @example
 * ```ts
 * import { COUNTRY_STATUSES, countries } from "@johnmorrisdotca/kuni";
 *
 * console.log(COUNTRY_STATUSES.map((status) => countries({ status }).length)); // [193, 2, 46, 2, 3, 4]
 * ```
 */
const COUNTRY_STATUSES = ["un-member", "un-observer", "territory", "special-region", "disputed", "uninhabited"] as const;

/** A continent's two letters: "AF", "AN", "AS", "EU", "NA", "OC" or "SA".
 *
 * @example
 * ```ts
 * import type { Continent } from "@johnmorrisdotca/kuni";
 * import { CONTINENTS } from "@johnmorrisdotca/kuni";
 *
 * const value: Continent = CONTINENTS[0];
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type Continent = (typeof CONTINENTS)[number];
/** A kind of subdivision, in kebab case: "prefecture", "state", "autonomous-community".
 *
 * @example
 * ```ts
 * import type { SubdivisionType } from "@johnmorrisdotca/kuni/subdivisions";
 * import { SUBDIVISION_TYPES } from "@johnmorrisdotca/kuni/subdivisions";
 *
 * const value: SubdivisionType = SUBDIVISION_TYPES[0];
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type SubdivisionType = (typeof SUBDIVISION_TYPES)[number];
/** A language every name is kept in: "en" or "ja".
 *
 * @example
 * ```ts
 * import type { Language } from "@johnmorrisdotca/kuni";
 *
 * const value: Language = "ja";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type Language = (typeof LANGUAGES)[number];
/** What a holder of a country code is: "un-member", "un-observer", "territory", "special-region", "disputed" or "uninhabited".
 *
 * @example
 * ```ts
 * import type { CountryStatus } from "@johnmorrisdotca/kuni";
 * import { country } from "@johnmorrisdotca/kuni";
 *
 * const value: CountryStatus = country("BM")!.status;
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type CountryStatus = (typeof COUNTRY_STATUSES)[number];

/** A country, or a territory with an ISO 3166-1 code of its own, as the lookups hand it out (frozen).
 *
 * @example
 * ```ts
 * import type { Country } from "@johnmorrisdotca/kuni";
 * import { country } from "@johnmorrisdotca/kuni";
 *
 * const value: Country = country("JP")!;
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface Country {
  /** The kinds of place, as sorted tag IDs, including their broader kinds. */
  readonly tags: readonly PlaceTagId[];
  /** ISO 3166-1 alpha-2, "JP" */
  alpha2: string;
  /** ISO 3166-1 alpha-3, "JPN" */
  alpha3: string;
  /** ISO 3166-1 numeric, three digits, "392" */
  numeric: string;
  /** "user" for a user-assigned code in common use: Kosovo, XK */
  kind: "iso" | "user";
  /** CLDR's names; local is the country's own name, where it differs */
  name: { en: string; ja: string; local?: string };
  /** CLDR's short form: "US" and アメリカ for the United States */
  shortName?: { en?: string; ja?: string };
  /** The Japanese name in hiragana, only where the name is written in kanji */
  reading?: string;
  /** The flag emoji: the two regional-indicator letters of alpha2 */
  flag: string;
  /** The continent it is in, in the seven-continent model: "AS". */
  continent: Continent;
  /** The UN M49 subregion, three digits: "030" is Eastern Asia */
  subregion?: string;
  /** The ITU country calling code, "+81"; "+1" for every member of the North American plan */
  callingCode?: string;
  /** ISO 4217 codes of the currencies in use now, from CLDR: ["JPY"] */
  currency?: string[];
  /** The country-code top-level domain without its dot: "jp", and "uk" for GB */
  tld?: string;
  /** The capital's name: English from countries-list, Japanese from Wikidata */
  capital?: { en: string; ja: string };
  /** IANA time zones, from zone.tab, in its order: ["Asia/Tokyo"] */
  zones?: string[];
  /** ISO 639-1 codes of the languages spoken, most used first */
  languages?: string[];
  /** The kind most of its first-level subdivisions are */
  subdivisionType?: SubdivisionType;
  /** Other names people use for it, in either language: "Holland", "UK", 米国 */
  aliases?: string[];
  /**
   * The International Olympic Committee's country code, three letters and not always the alpha-3: "JPN", "GER" for
   * Germany (DEU), "SUI" for Switzerland (CHE). From Wikidata (P984). Absent for the countries with no National
   * Olympic Committee.
   */
  ioc?: string;
  /**
   * What it is: "un-member" for the 193 members of the United Nations, "un-observer" for its two non-member observer
   * states, "territory" for a place that belongs to another state, "special-region" for Hong Kong and Macao,
   * "disputed" where no sovereign can be given without taking a side, and "uninhabited" where nobody lives for good.
   * docs/status.md lists every one that is not a member, with the reason.
   */
  status: CountryStatus;
  /** The alpha-2 code of the state it belongs to: "GB" for Bermuda, "DK" for Greenland. Absent for a state, and where the sources name none. */
  sovereign?: string;
  /**
   * What kind of place it is, usually from Wikidata’s class for it: "British Overseas Territory" and
   * イギリスの海外領土. Absent for the members and observers of the United Nations; ja is null where Wikidata has no
   * Japanese word. For BQ the type describes the three municipalities together.
   */
  type?: { en: string; ja: string | null };
}

/** A subdivision of a country (a state, a province, a prefecture), with its ISO 3166-2 code, as the lookups hand it out (frozen).
 *
 * @example
 * ```ts
 * import type { Subdivision } from "@johnmorrisdotca/kuni/subdivisions";
 * import { subdivision } from "@johnmorrisdotca/kuni/subdivisions";
 *
 * const value: Subdivision = subdivision("JP-13")!;
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface Subdivision {
  /** The kinds of place, as sorted tag IDs, including their broader kinds. */
  readonly tags: readonly PlaceTagId[];
  /** ISO 3166-2, always in full: "JP-13", "CA-ON", "US-NY" */
  code: string;
  /** ISO 3166-1 alpha-2 of the country it is in: "JP" */
  country: string;
  /** The part after the hyphen: "13", "ON", "NY" */
  shortCode: string;
  /** What kind of place it is; null when no source says */
  type: SubdivisionType | null;
  /** 1 for a country's first division; 2 and 3 for those inside one (France's departments) */
  level: 1 | 2 | 3;
  /** The code of the subdivision it is inside, for levels 2 and 3: "FR-ARA" for "FR-01" */
  parent?: string;
  /** ja is null where no source has a Japanese name, never a guess */
  name: { en: string; ja: string | null };
  /** The name in hiragana, for Japan's prefectures: "とうきょうと" */
  reading?: string;
  /**
   * The codes CLDR has retired for this subdivision, in code order: "FR-A", "FR-G" and "FR-M" for "FR-GES". Present
   * only where there are some. A retired code of a split is on each of its successors.
   */
  formerCodes?: readonly string[];
  /**
   * The names of the counties this one was made from again, where a retired code was divided: "Viken" for "NO-31",
   * "NO-32" and "NO-33". Present only where there are some, and searched by `subdivisionsByName`.
   */
  formerNames?: readonly string[];
  /** Other English names it is found by in `subdivisionsByName`, not shown as its name: CLDR's colloquial form ("Kyivshchyna" for Kyiv Oblast). Absent for most. */
  aliases?: readonly string[];
}

/** The side of the road a country drives on.
 *
 * @example
 * ```ts
 * import type { DrivingSide } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: DrivingSide = "left";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type DrivingSide = "left" | "right";
/** The first day of the week on a calendar there, as CLDR writes it.
 *
 * @example
 * ```ts
 * import type { WeekStart } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: WeekStart = "mon";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type WeekStart = "mon" | "sun" | "sat" | "fri";
/** The system of measurement in everyday use, as CLDR writes it: the United States' and Britain's are their own.
 *
 * @example
 * ```ts
 * import type { MeasurementSystem } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: MeasurementSystem = "metric";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type MeasurementSystem = "metric" | "US" | "UK";
/** The paper size in everyday use, as CLDR writes it.
 *
 * @example
 * ```ts
 * import type { PaperSize } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: PaperSize = "A4";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type PaperSize = "A4" | "US-Letter";
/** The clock in everyday use, named as an hour cycle is in JavaScript: "h12" is 1 to 12 with AM and PM, "h23" is 0 to 23.
 *
 * @example
 * ```ts
 * import type { HourCycle } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: HourCycle = "h23";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type HourCycle = "h12" | "h23";

/** A point on the earth, in degrees: north and east are positive.
 *
 * @example
 * ```ts
 * import type { LatLon } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: LatLon = {lat:35.68,lon:139.76};
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface LatLon {
  /** Latitude in degrees, north positive: -90 to 90. */
  lat: number;
  /** Longitude in degrees, east positive: -180 to 180. */
  lon: number;
}

/** What a capital city is the capital for. `official` is the capital the country's own law or government calls its capital; `administrative`, `legislative` and `judicial` are the seats of that branch of government, in the word the source uses; `seat` is the seat of government where the source does not say which branch; `political` and `economic` are the capital the source calls the political capital (Burundi's Gitega) or the economic capital (Bujumbura, Abidjan), and a source's "commercial" capital is `economic`. Where a source's own word is another (constitutional, commercial), the role is the nearest of these seven and the word is in the note.
 *
 * @example
 * ```ts
 * import type { CapitalRole } from "@johnmorrisdotca/kuni/capitals";
 *
 * const value: CapitalRole = "legislative";
 * console.log(value); // "legislative"
 * ```
 */
type CapitalRole = "official" | "administrative" | "legislative" | "judicial" | "seat" | "political" | "economic";

/** One capital city of a country that has more than one, or whose capital is not the one `capital` names alone, from `capitalsOf` in the /capitals entry.
 *
 * @example
 * ```ts
 * import type { CountryCapital } from "@johnmorrisdotca/kuni/capitals";
 * import { capitalsOf } from "@johnmorrisdotca/kuni/capitals";
 *
 * const value: CountryCapital = capitalsOf("ZA")![1];
 * console.log(value.name.en, value.role); // "Cape Town" "legislative"
 * ```
 */
interface CountryCapital {
  /** The city's name: kuni's own, in English and Japanese; `ja` is null where kuni has no Japanese name for it. */
  name: { en: string; ja: string | null };
  /** What it is the capital for. */
  role: CapitalRole;
  /** Present and `true` where the country's capital is disputed. No entry has it yet: a disputed capital is a decision for the maintainer, so Israel and the Palestinian Territories have no entry. */
  disputed?: boolean;
  /** Where the source's word for the role is not one of the five, the word, and what the source says of the country's other cities; absent where there is nothing to add. */
  note?: string;
}

/** The facts about one country, from the /facts entry: plain numbers and codes, `null` where a source has none.
 *
 * @example
 * ```ts
 * import type { CountryFacts } from "@johnmorrisdotca/kuni/facts";
 * import { facts } from "@johnmorrisdotca/kuni/facts";
 *
 * const value: CountryFacts = facts("JP")!;
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface CountryFacts {
  /** ISO 3166-1 alpha-2, "JP" */
  alpha2: string;
  /** People: the World Bank's figure for one year that is the same for every country, Wikidata's where the World Bank has none; null where there is no permanent population (Antarctica) */
  population: number | null;
  /** The year the population is for: the same year for every country but those with `populationSource` "Wikidata"; null only where the figure has none (0, uninhabited) */
  populationYear: number | null;
  /** Where the population is from: "World Bank SP.POP.TOTL" (CC BY 4.0), or "Wikidata" (CC0) for a country the World Bank does not give; null where there is no population */
  populationSource: "World Bank SP.POP.TOTL" | "Wikidata" | null;
  /** Area in square kilometres, from Wikidata */
  areaKm2: number | null;
  /** The year the area is for, where Wikidata says; most areas carry no year */
  areaYear: number | null;
  /** "land" where the only figure is for the land alone; null with no area */
  areaOf: "whole" | "land" | null;
  /** Wikidata's coordinate location for the country: a representative point, not a computed centroid */
  point: LatLon | null;
  /** The capital's coordinates; null where there is no capital */
  capitalPoint: LatLon | null;
  /**
   * The IANA time zone the capital keeps, "Asia/Tokyo": of a country with one zone in IANA's zone.tab, that zone; of one
   * with several, the zone whose principal city is nearest the capital, checked by hand for each (docs/facts.md lists
   * the few set by name, with the reason: Astana keeps Asia/Almaty). Null where there is no capital or no zone.
   */
  capitalZone: string | null;
  /** Alpha-2 codes of the countries it shares a land border with; [] for an island */
  borders: readonly string[];
  /** null where there are no public roads */
  drivingSide: DrivingSide | null;
  /** The first day of the week on a calendar there, from CLDR: "mon" for most, "sun" for the United States and Japan. */
  weekStart: WeekStart;
  /** The system of measurement in everyday use, from CLDR: "metric", or "US" and "UK". */
  measurement: MeasurementSystem;
  /** The paper size in everyday use, from CLDR: "A4", or "US-Letter" in the Americas' Letter countries. */
  paper: PaperSize;
  /** The clock CLDR prefers there: "h12" (1 to 12, with AM and PM) or "h23" (0 to 23). */
  hourCycle: HourCycle;
}

/** The facts about one subdivision, from the /subdivision-facts entry: `null` where Wikidata has none, or gives two.
 *
 * @example
 * ```ts
 * import type { SubdivisionFacts } from "@johnmorrisdotca/kuni/subdivision-facts";
 * import { loadSubdivisionFacts } from "@johnmorrisdotca/kuni/subdivision-facts";
 *
 * const value: SubdivisionFacts = (await loadSubdivisionFacts("JP"))![0];
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
interface SubdivisionFacts {
  /** ISO 3166-2, "JP-13" */
  code: string;
  /** The seat of its government; reading in hiragana */
  capital: { en: string; ja: string | null; reading?: string } | null;
  /** The capital's coordinates */
  capitalPoint: LatLon | null;
  /** People, from Wikidata */
  population: number | null;
  /** The year the population is for, where Wikidata says */
  populationYear: number | null;
  /** Area in square kilometres, from Wikidata */
  areaKm2: number | null;
  /** The year the area is for, where Wikidata says */
  areaYear: number | null;
  /** Wikidata's coordinate location for the subdivision */
  point: LatLon | null;
}

/**
 * What kind of grouping it is: a continent, a UN M49 area, an international body's members, a well-known informal
 * grouping, or a grouping of the subdivisions inside one country.
 *
 * @example
 * ```ts
 * import { GROUPING_KINDS, groupings } from "@johnmorrisdotca/kuni/groupings";
 *
 * console.log(GROUPING_KINDS.map((kind) => groupings({ kind }).length)[0]); // 7
 * ```
 */
const GROUPING_KINDS = ["continent", "m49", "membership", "informal", "subdivision"] as const;
/** What kind of grouping it is: "continent", "m49", "membership", "informal" or "subdivision".
 *
 * @example
 * ```ts
 * import type { GroupingKind } from "@johnmorrisdotca/kuni/groupings";
 * import { GROUPING_KINDS } from "@johnmorrisdotca/kuni/groupings";
 *
 * const value: GroupingKind = GROUPING_KINDS[0];
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type GroupingKind = (typeof GROUPING_KINDS)[number];

/** How a country stands with a body when it is not a member.
 *
 * @example
 * ```ts
 * import type { GroupingStatus } from "@johnmorrisdotca/kuni/groupings";
 *
 * const value: GroupingStatus = "observer";
 * console.log(typeof value === "object" ? Object.keys(value).slice(0,6) : value);
 * ```
 */
type GroupingStatus = "candidate" | "associate" | "observer" | "suspended";

export { CONTINENTS, COUNTRY_STATUSES, GROUPING_KINDS, LANGUAGES, SUBDIVISION_TYPES };
export type { CapitalRole, Continent, Country, CountryCapital, CountryFacts, CountryStatus, GroupingKind, GroupingStatus, DrivingSide, HourCycle, Language, LatLon, MeasurementSystem, PaperSize, Subdivision, SubdivisionFacts, SubdivisionType, WeekStart };
