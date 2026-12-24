// Makes the four tiers of /cities from the two inputs data-sources/ holds: the Wikidata snapshot
// (wikidata-cities-<day>.json, scripts/fetch-cities.ts) and Natural Earth's populated places
// (natural-earth-populated-places-<version>.json). The choices:
//
//   - A city is a Wikidata item. A Natural Earth place joins it through the place's WIKIDATAID; one with none is
//     matched to a Wikidata item of its country within 15 km that has the same name, and is otherwise left out.
//   - Wikidata's fact is kept where it has one. Natural Earth fills the Japanese name, the population and the point
//     where Wikidata has none, and says so in the row's source bits. Natural Earth's capital class adds a capital
//     where Wikidata names none.
//   - The population is the best-ranked statement of the latest day; of statements with no day, the largest.
//   - The subdivision is the first-level one (kuni's own list of ISO 3166-2 codes) among the codes of the places the
//     city is in; the others, and codes kuni does not list, are not kept.
//   - Capitals: a country has exactly one national capital (Natural Earth's "Admin-0 capital" among the items that are a
//     capital of it, else the most populous Wikidata names); the others, and Natural Earth's "Admin-0 capital alt", are
//     alternates. A capital of a subdivision needs an ISO 3166-2 code kuni lists. Every capital says what it is the capital of.
//   - One city once: two items of one name within 15 km, one of them of 100,000 people or more, are one city.
//   - Tiers: `capitals` holds every capital of any size; `1m`, `100k` and `15k` hold every city (capitals too) of that
//     many people. A city with no population that is not a capital is left out.
//   - Names: English is Wikidata's label, else Natural Earth's English name. A city with neither is left out.
//   - The native name is the label in the country's official language (P37), with Wikidata's native label (P1705) only
//     as the fallback (scripts/fetch-cities.ts chooses it); it is `null` where it is the English name.

import type { CityRow } from "../src/city-rows.ts";
import type { CityPopulation } from "./city-populations.ts";
import { METRO_LINKS } from "./metro-links.ts";
import { URBAN_FACTS } from "./urban-facts.ts";
import { FLOOR, JA_NAMES, JA_WRONG, AREA_NAME, UNIT_WORD, CIVIL_TOWNSHIP_STATES, ENGLISH_NAMES, WRONG_POPULATIONS, SUBDIVISION_SHARE, SUBDIVISION_SHARE_OWN, NOT_INSIDE, SAME_CENSUS_MIN, SAME_CENSUS_KM, SAME_CENSUS_LEAD, IBGE_CHANGE, fromIbge, ESTIMATE_SITES, AREA_SHARE, ISLAND, LAND_KM, STALE_BEFORE, SEPARATE_CODES, WESTERN_SAHARA, NOT_CITIES } from "./cities-config.ts";
import type { ConfirmedSameCensus } from "./cities-config.ts";

type TierName = "capitals" | "1m" | "100k" | "15k";

// [item number, en, ja, native, native language, point, country, populations, subdivision codes, capital codes]
type WikidataItem = [number, string | null, string | null, string | null, string | null, [number, number] | null, string | null, [number, string | null][], string[], string[]];
interface CitiesSnapshot {
  read: string;
  floor: number;
  counts: Record<string, number>;
  items: WikidataItem[];
}
// What each population figure rests on: data-sources/wikidata-city-populations-<day>.json (scripts/fetch-city-populations.ts).
// [value, day, rank (2 preferred, 1 normal), method (P459: "census", "estimate", "register", else the item), [reference hosts]]
type PopulationStatement = [number, string | null, 1 | 2, string | null, string[]];
interface PopulationsSnapshot {
  read: string;
  /** The items that are an island, an atoll, a reef island or an archipelago (P31), by class. */
  land: Record<string, number[]>;
  statements: [number, PopulationStatement[]][];
}
// [item, NAME, NAME_EN, NAME_JA, latitude, longitude, POP_MAX, FEATURECLA, ISO_A2, NE_ID]
type NePlace = [string | null, string, string | null, string | null, number, number, number | null, string, string | null, number | null];
interface NaturalEarthFile {
  release: string;
  places: NePlace[];
}

interface Report {
  read: string;
  neRelease: string;
  tiers: Record<TierName, { cities: number; ja: number; jaFromNaturalEarth: number; populationFromNaturalEarth: number }>;
  total: number;
  wikidataItems: number;
  naturalEarthPlaces: number;
  naturalEarthJoined: number;
  naturalEarthToArea: number;
  naturalEarthMatchedByPlace: number;
  naturalEarthOnly: number;
  naturalEarthLeftOut: { noItemNoMatch: number; noCountry: number; belowFloor: number };
  leftOut: { noName: number; noPoint: number; noCountry: number; noPopulation: number; belowFloor: number; area: number; duplicate: number; township: number };
  /**
   * The figures not used as a city's own (scripts/cities.ts, "The figure"), each by the item's id: a web site's estimate,
   * a larger area's figure, a figure above that of a subdivision the city lies in (`subdivisionFigure`); those set by hand (CITY_POPULATIONS); and the items that
   * are land with a town on it (an island) or no town at all (an atoll).
   */
  figures: { estimateSite: string[]; areaFigure: string[]; subdivisionFigure: string[]; naturalEarthFigure: string[]; ibgeCensus: string[]; setByHand: string[]; land: string[] };
  /** The identical census figures of two or more cities of one country, each refused (SAME_CENSUS_MIN): the country, the figure, its day and the ids. */
  sameCensus: { country: string; value: number; day: string | null; ids: string[]; kept: string | null }[];
  /** The cities placed in a country with a code of its own rather than its parent's (Dededo in GU, not US), by the pair of codes. */
  ownCountry: Record<string, number>;
  /** The cities that have a metropolitan area (CityRow's metro columns). */
  withMetro: number;
  /** Cities inside another city's urban area (Mississauga, in Toronto's), ranked after every city that heads one. */
  inMetroOf: number;
  /** Cities of China and India with no census urban figure, ranked after those with one. */
  withoutUrbanFigure: number;
  /** The urban areas of an official source that name no city kuni has. */
  areasUnmatched: string[];
  /** Each civil township and each unit or part of a city left out (step 1c), by its id, and the city its id answers with (null for none). */
  townshipCities: Record<string, string | null>;
  /** Units Natural Earth names with no city apart, kept as the town Natural Earth has (Yishui County as Yishui). */
  unitTowns: number;
  capitals: { national: number; alternate: number; subdivision: number; droppedWithoutCode: number };
  jaFromNaturalEarth: number;
  populationFromNaturalEarth: number;
  withoutJa: number;
  withoutNative: number;
  withoutSubdivision: number;
}

const RADIANS = Math.PI / 180;
const km = (a: [number, number], b: [number, number]): number => {
  const half = Math.sin(((b[0] - a[0]) * RADIANS) / 2) ** 2 + Math.cos(a[0] * RADIANS) * Math.cos(b[0] * RADIANS) * Math.sin(((b[1] - a[1]) * RADIANS) / 2) ** 2;

  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(half)));
};
const simple = (text: string): string => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const rounded = (value: number): number => Math.round(value * 10000) / 10000;

// The population Wikidata gives: the latest day's, else the largest of those with no day.
const populationOf = (pops: [number, string | null][]): { value: number; day: string | null } | null => {
  if (pops.length === 0) return null;
  const dated = pops.filter(([, day]) => day !== null).sort((a, b) => (a[1]! < b[1]! ? 1 : a[1]! > b[1]! ? -1 : b[0] - a[0]));
  const pick = dated[0] ?? [...pops].sort((a, b) => b[0] - a[0])[0]!;

  return { value: pick[0], day: pick[1] };
};

// "2020-01-01" is kept as the year 2020; any other day as it is. Years before 1000 and days of no use are dropped.
const dateOf = (day: string | null): number | string | null => {
  if (day === null || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;

  return day.endsWith("-01-01") ? Number(day.slice(0, 4)) : day;
};

// The metropolitan areas round the cities: data-sources/wikidata-metros-<day>.json (scripts/fetch-metros.ts).
interface MetrosSnapshot {
  read: string;
  links: [number, number, string][];
  areas: [number, string | null, [number, string | null][]][];
}

// Statistics Canada's census metropolitan areas and agglomerations: data-sources/statcan-cma-2021.json (scripts/fetch-statcan.ts).
interface StatcanSnapshot {
  read: string;
  places: [string, string, string, "CMA" | "CA", number][];
}
// The official urban areas: data-sources/urban-areas-<day>.json (scripts/fetch-urban.ts).
interface UrbanSnapshot {
  read: string;
  statcan: { estimatesFor: string; estimates: [string, number][]; members: [string, string, string][] };
  census: { areas: [string, string, "MSA" | "μSA", number][] };
  oecd: { areas: [string, string, string, number, number][] };
}
// A census subdivision's DGUID holds its province's number: 2021A0005 35 21005 is in Ontario.
const PROVINCE_NUMBERS: Readonly<Record<string, string>> = { "10": "CA-NL", "11": "CA-PE", "12": "CA-NS", "13": "CA-NB", "24": "CA-QC", "35": "CA-ON", "46": "CA-MB", "47": "CA-SK", "48": "CA-AB", "59": "CA-BC", "60": "CA-YT", "61": "CA-NT", "62": "CA-NU" };
const PROVINCES: Readonly<Record<string, string>> = {
  "Newfoundland and Labrador": "CA-NL", "Prince Edward Island": "CA-PE", "Nova Scotia": "CA-NS", "New Brunswick": "CA-NB", Quebec: "CA-QC", Ontario: "CA-ON", Manitoba: "CA-MB",
  Saskatchewan: "CA-SK", Alberta: "CA-AB", "British Columbia": "CA-BC", Yukon: "CA-YT", "Northwest Territories": "CA-NT", Nunavut: "CA-NU",
};

// The figure a row is ranked by (its metro's people where it has one, else its own), most first, then its id.
// A city inside another's urban area (a row of 15 columns) comes after every city that heads one.
// So does a city of China or India below their census lists (bit 32), by its metro's figure where it has one.
const rankOf = (row: CityRow): number => {
  if (row.length === 15) return (row[3] ?? 0) - 1e12;
  const figure = row.length > 15 ? (row[16] as number) : (row[3] ?? 0);

  return row[13] & 32 ? figure - 1e12 : figure;
};
const byRank = (a: CityRow, b: CityRow): number => rankOf(b) - rankOf(a) || String(a[0]).localeCompare(String(b[0]), "en", { numeric: true });

// A city's metropolitan area: an area Wikidata links to it (scripts/fetch-metros.ts says how) whose English name holds the
// city's ("Metro Vancouver", "Paris metropolitan area", "Atlanta-Sandy Springs-Roswell metropolitan area"), or that is named
// after it (P138). An area that holds the names of several of its cities belongs to the one named first ("Dallas–Fort
// Worth" to Dallas). A statistical area (P8138) comes first, else the most populous; it must have more people than the
// city itself. Rhine-Ruhr names no city of its own, so it is nobody's metro.
type Metro = { id: number | string; en: string; population: number; date: number | string | null };
const metroChooser = (
  metros: MetrosSnapshot | undefined,
  snapshot: CitiesSnapshot,
  statcan: StatcanSnapshot | undefined,
): ((city: number, population: number | null, en: string, country: string, subdivision: string | null) => Metro | null) => {
  const fromWikidata = wikidataMetros(metros, snapshot);
  // A Canadian city takes its census metropolitan area, else its census agglomeration, by Statistics Canada: the first
  // name of one ("Ottawa - Gatineau" is Ottawa's) the city's, in its province. Wikidata has no figure for Toronto's.
  const census = new Map<string, Metro>();
  for (const [name, province, dguid, kind, people] of statcan?.places ?? []) {
    const key = `${PROVINCES[province] ?? ""} ${simple(name.split(" - ")[0]!)}`;
    if (census.has(key) && kind === "CA") continue;
    census.set(key, { id: `statcan:${dguid}`, en: `${name} ${kind === "CMA" ? "census metropolitan area" : "census agglomeration"}`, population: people, date: "2021-05-11" });
  }

  return (city, population, en, country, subdivision) => {
    if (country === "CA" && subdivision !== null) {
      const found = census.get(`${subdivision} ${simple(en)}`);
      if (found !== undefined && found.population > (population ?? 0)) return found;
    }

    return fromWikidata(city, population);
  };
};

// Which figure a country's cities are ranked by: one definition for each country, an official one where there is one.
// Canada: Statistics Canada's census metropolitan areas and agglomerations; the United States: the Census Bureau's
// metropolitan and micropolitan statistical areas; the other members of the OECD: its functional urban areas; China and
// India: the urban figures of their own censuses for their first cities (URBAN_FACTS in scripts/urban-facts.ts);
// every other country: each city's own figure, an estimate.
type AreaSource = "statcan" | "census" | "oecd" | "facts" | "wikidata";
const areaSourceOf = (country: string, urban: UrbanSnapshot | undefined): AreaSource => {
  if (urban === undefined) return "wikidata";
  if (country === "CA") return "statcan";
  if (country === "US") return "census";
  if (urban.oecd.areas.some((area) => area[2] === country)) return "oecd";

  return URBAN_FACTS[country] === undefined ? "wikidata" : "facts";
};

// The names a city is known by, for matching an area's: "New York City" is the New York of the Census Bureau's
// "New York-Newark-Jersey City"; "Washington, D.C." its Washington; München Munich's native name.
const nameKeys = (one: { en: string; native: string | null }): Set<string> =>
  new Set([one.en, one.en.replace(/ City$/, ""), one.en.replace(/-shi$/, ""), one.en.split(",")[0]!, ...(one.native === null ? [] : [one.native])].map(simple).filter((key) => key !== ""));
// The names an area's title may stand for, longest first: "Winston-Salem" before "Winston", each of "Alicante/Alacant",
// and the name without its brackets or "D.C." ("Oldenburg (Oldenburg)", "Bogotá D.C."); the first a city has is used.
const areaNames = (title: string): string[] => {
  const plain = title.replace(/\s*\([^)]*\)/g, "").replace(/ D\.C\.$/, "").replace(/ City$/, "").replace(/^Urban /, "").trim();
  return plain.split("/").flatMap((part) => {
    const pieces = part.trim().split(/\s*-+\s*/);
    return pieces.map((_, at) => pieces.slice(0, pieces.length - at).join("-"));
  });
};

interface UrbanCity {
  number: number | string;
  en: string;
  native: string | null;
  country: string;
  subdivision: string | null;
  population: number | null;
  point: [number, number];
}

// The urban area each city heads, by its country's source (areaSourceOf), and the cities the source itself names inside
// another city's area (the Census Bureau's "Dallas-Fort Worth-Arlington" holds Fort Worth).
// An area belongs to the city its name names first, in its province or state, the most populous where two share the
// name; OECD_AREAS sets those whose name is no city's.
const urbanAreas = <T extends UrbanCity>(
  cities: readonly T[],
  urban: UrbanSnapshot,
  statcan: StatcanSnapshot | undefined,
  oecdNames: Readonly<Record<string, number>>,
): { heads: Map<T, Metro>; named: Map<T, T>; unmatched: string[] } => {
  const heads = new Map<T, Metro>();
  const named = new Map<T, T>();
  const unmatched: string[] = [];
  const byKey = new Map<string, T[]>();
  for (const city of cities) for (const key of nameKeys(city)) byKey.set(`${city.country} ${key}`, [...(byKey.get(`${city.country} ${key}`) ?? []), city]);
  const pick = (country: string, title: string, near: (city: T) => boolean): T | undefined => {
    for (const name of areaNames(title)) {
      const found = (byKey.get(`${country} ${simple(name)}`) ?? []).filter(near).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
      if (found !== undefined) return found;
    }

    return undefined;
  };
  const inSubdivision = (subdivision: string | null) => (city: T) => subdivision === null || city.subdivision === subdivision;
  const give = (city: T | undefined, metro: Metro, label: string): void => {
    if (city === undefined) unmatched.push(label);
    else if (!heads.has(city) || heads.get(city)!.population < metro.population) heads.set(city, metro);
  };
  const byNumber = new Map(cities.map((city) => [city.number, city]));
  // Canada: the estimate of 1 July of the latest year where there is one, else the 2021 Census.
  const estimates = new Map(urban.statcan.estimates);
  for (const [name, province, dguid, , people] of statcan?.places ?? []) {
    const first = name.split(" - ")[0]!.split(" / ")[0]!;
    const estimate = estimates.get(dguid);
    give(pick("CA", first, inSubdivision(PROVINCES[province] ?? null)), { id: `statcan:${dguid}`, en: name, population: estimate ?? people, date: estimate === undefined ? "2021-05-11" : urban.statcan.estimatesFor }, `CA ${name}`);
  }
  // The United States: "New York-Newark-Jersey City, NY-NJ" is New York City's, in New York; Newark and Jersey City are in it.
  for (const [code, title, , people] of urban.census.areas) {
    const [places, states] = title.split(", ");
    const head = pick("US", places!, inSubdivision(`US-${states!.split("-")[0]}`));
    give(head, { id: `census:${code}`, en: title, population: people, date: "2024-07-01" }, `US ${title}`);
    const stateCodes = new Set(states!.split("-").map((state) => `US-${state}`));
    for (const other of places!.split(/-+/).slice(1)) {
      const city = pick("US", other, (one) => one.subdivision !== null && stateCodes.has(one.subdivision));
      if (head !== undefined && city !== undefined && city !== head) named.set(city, head);
    }
  }
  // The OECD's functional urban areas, in its other members: "Greater Sydney", "New York (Greater)", "Köln".
  for (const [code, name, country, year, people] of urban.oecd.areas) {
    if (areaSourceOf(country, urban) !== "oecd") continue;
    const set = oecdNames[code];
    const city = set !== undefined ? byNumber.get(set) : pick(country, name.replace(/ \(Greater\)$/, "").replace(/^Greater /, ""), () => true);
    give(city, { id: `oecd:${code}`, en: name.replace(/ urban area$/, ""), population: people, date: year }, `${country} ${code} ${name}`);
  }
  // China and India: their censuses' urban figures for their first cities, set by the city's name.
  for (const [country, set] of Object.entries(URBAN_FACTS)) {
    if (areaSourceOf(country, urban) !== "facts") continue;
    for (const fact of set.facts) give(pick(country, fact.city, () => true), { id: `${set.prefix}:${fact.area}`, en: fact.area, population: fact.population, date: set.date }, `${country} ${fact.area}`);
  }

  return { heads, named, unmatched };
};

const wikidataMetros = (metros: MetrosSnapshot | undefined, snapshot: CitiesSnapshot): ((city: number, population: number | null) => Metro | null) => {
  if (metros === undefined) return () => null;
  const label = new Map(snapshot.items.map((item) => [item[0], item[1]]));
  const areas = new Map(metros.areas.map(([id, en, pops]) => [id, { en, people: populationOf(pops) }]));
  // Where a city's name stands in an area's, as whole words (dashes, slashes and commas read as spaces); -1 where it does not.
  const words = (text: string): string => ` ${text.toLowerCase().replace(/[-–—/,()]/g, " ").replace(/\s+/g, " ").trim()} `;
  const position = (area: string, city: string): number => words(area).indexOf(words(city));
  // An area's name without the words that come before its city's: "Metro Vancouver", "Greater Tokyo Area".
  const joined = (area: string): boolean => /[-–—/]/.test(lead(area).split(/ (metropolitan|urban|metro|area|region|agglomeration)/i)[0] ?? "");
  const lead = (area: string): string => area.replace(/^(the |greater |metro |metropolitan |metropolis of |eurometropolis of |agglomeration of |urban agglomeration of )+/i, "");
  // Which of an area's linked cities it belongs to: the one whose name comes first in the area's name.
  const citiesOfArea = new Map<number, Set<number>>();
  for (const [city, area] of metros.links) citiesOfArea.set(area, (citiesOfArea.get(area) ?? new Set()).add(city));
  const owner = new Map<number, number>();
  for (const [area, cities] of citiesOfArea) {
    const en = areas.get(area)?.en;
    if (en === null || en === undefined) continue;
    let best: { city: number; at: number } | null = null;
    for (const city of cities) {
      const name = label.get(city);
      if (name === null || name === undefined) continue;
      // "New York City" is the New York of "New York metropolitan area". The city must be the first place the area's name
      // names, after a word such as Greater or Metro: Milan's metro is not Como's.
      const at = [name, name.replace(/ City$/, "")].map((one) => position(lead(en), one)).filter((one) => one === 0)[0] ?? -1;
      if (at >= 0 && (best === null || at < best.at)) best = { city, at };
    }
    if (best !== null) owner.set(area, best.city);
  }
  const namedAfter = new Map<number, number>();
  for (const [, area, how] of metros.links) if (how === "P138") namedAfter.set(area, (namedAfter.get(area) ?? 0) + 1);
  const byCity = new Map<number, { area: number; how: string }[]>();
  for (const [city, area, how] of metros.links) byCity.set(city, [...(byCity.get(city) ?? []), { area, how }]);
  // The links set by name (scripts/metro-links.ts): the area is the city's own.
  for (const [city, { area }] of Object.entries(METRO_LINKS)) {
    const number = Number(city.slice(1));
    byCity.set(number, [...(byCity.get(number) ?? []), { area, how: "kuni" }]);
    owner.set(area, number);
  }

  return (city, population) => {
    // Named after the city alone: Keihanshin is named after Kyoto, Osaka and Kobe, and belongs to none of them.
    const choices = (byCity.get(city) ?? []).filter(({ area, how }) => owner.get(area) === city || (how === "P138" && !owner.has(area) && (namedAfter.get(area) ?? 0) === 1));
    const best = choices
      .map(({ area, how }) => ({ area, how, en: areas.get(area)?.en ?? null, people: areas.get(area)?.people ?? null }))
      .filter((one): one is { area: number; how: string; en: string; people: { value: number; day: string | null } } => one.en !== null && one.people !== null && one.people.value > (population ?? 0))
      // A statistical area first (Atlanta-Sandy Springs-Roswell); then one named for this city alone, not joined to
      // another (Katowice's own, before Katowice-Ostrava); then the most populous.
      .sort((a, b) => Number(b.how === "P8138") - Number(a.how === "P8138") || Number(joined(a.en)) - Number(joined(b.en)) || b.people.value - a.people.value || a.area - b.area)[0];

    return best === undefined ? null : { id: best.area, en: best.en, population: best.people.value, date: dateOf(best.people.day) };
  };
};

interface Candidate {
  number: number | string;
  en: string;
  ja: string | null;
  native: string | null;
  nativeLanguage: string | null;
  point: [number, number];
  country: string;
  population: number | null;
  populationDate: number | string | null;
  subdivision: string | null;
  codes: string[];
  neKind: string | null;
  sources: number;
  viaPlace: boolean;
}

const buildCitiesOnce = (input: { confirmed?: Readonly<Record<string, ConfirmedSameCensus>>; onCensus?: (pick: { id: string; country: string; value: number; day: string | null }) => void; refused?: Readonly<Record<string, readonly number[]>>; snapshot: CitiesSnapshot; naturalEarth: NaturalEarthFile; levels: ReadonlyMap<string, number>; countries: ReadonlySet<string>; subdivisions?: ReadonlySet<string>; capitalNames?: ReadonlyMap<string, string>; metros?: MetrosSnapshot; statcan?: StatcanSnapshot; urban?: UrbanSnapshot; oecdNames?: Readonly<Record<string, number>>; insideAreas?: Readonly<Record<string, number>>; insideSubdivisions?: Readonly<Record<string, number>>; populations?: PopulationsSnapshot; areas?: ReadonlyMap<string, { en: string; population: number | null; items: readonly string[]; year?: number | null }>; cityPopulations?: Readonly<Record<string, CityPopulation>> }): { rows: CityRow[]; tiers: Record<TierName, CityRow[]>; report: Report } => {
  const { snapshot, naturalEarth, levels, countries } = input;
  // Statistics Canada's areas come from urbanAreas where the official areas are given; the chooser is Wikidata's alone then.
  const metroOf = metroChooser(input.metros, snapshot, input.urban === undefined ? input.statcan : undefined);
  // Every ISO 3166-2 code kuni lists, at any level, for the codes a capital is the capital of.
  const known = input.subdivisions ?? new Set(levels.keys());
  const emptyStats = () => ({ cities: 0, ja: 0, jaFromNaturalEarth: 0, populationFromNaturalEarth: 0 });
  const report: Report = {
    read: snapshot.read,
    neRelease: naturalEarth.release,
    tiers: { capitals: emptyStats(), "1m": emptyStats(), "100k": emptyStats(), "15k": emptyStats() },
    total: 0,
    wikidataItems: snapshot.items.length,
    naturalEarthPlaces: naturalEarth.places.length,
    naturalEarthJoined: 0,
    naturalEarthToArea: 0,
    naturalEarthMatchedByPlace: 0,
    naturalEarthOnly: 0,
    naturalEarthLeftOut: { noItemNoMatch: 0, noCountry: 0, belowFloor: 0 },
    leftOut: { noName: 0, noPoint: 0, noCountry: 0, noPopulation: 0, belowFloor: 0, area: 0, duplicate: 0, township: 0 },
    sameCensus: [],
    figures: { estimateSite: [], areaFigure: [], subdivisionFigure: [], naturalEarthFigure: [], ibgeCensus: [], setByHand: [], land: [] },
    ownCountry: {},
    townshipCities: {},
    unitTowns: 0,
    withMetro: 0,
    inMetroOf: 0,
    withoutUrbanFigure: 0,
    areasUnmatched: [],
    capitals: { national: 0, alternate: 0, subdivision: 0, droppedWithoutCode: 0 },
    jaFromNaturalEarth: 0,
    populationFromNaturalEarth: 0,
    withoutJa: 0,
    withoutNative: 0,
    withoutSubdivision: 0,
  };

  const wikidata = new Map<string, WikidataItem>(snapshot.items.map((item) => [`Q${item[0]}`, item]));
  const ne = new Map<string, NePlace>();
  const unmatched: NePlace[] = [];
  // The items of each country, and the one of them a place names by its own name within 15 km (not an area or a unit).
  const byCountry = new Map<string, WikidataItem[]>();
  for (const item of snapshot.items) if (item[6] !== null) byCountry.set(item[6], [...(byCountry.get(item[6]) ?? []), item]);
  const sameCity = (place: NePlace, cityOnly: boolean): WikidataItem | undefined => {
    const names = [place[1], place[2]].flatMap((name) => (name === null ? [] : [simple(name)]));

    return (place[8] === null ? [] : (byCountry.get(place[8]) ?? [])).find(
      (item) => item[5] !== null && km(item[5], [place[4], place[5]]) < 15 && [item[1], item[2]].some((name) => name !== null && names.includes(simple(name))) && !(cityOnly && item[1] !== null && AREA_NAME.test(item[1])),
    );
  };
  for (const place of naturalEarth.places) {
    const item = place[0] === null ? undefined : wikidata.get(place[0]);
    // A place whose item is an area or a unit (Jamalpur pointing at Jamalpur District) while the snapshot also holds the
    // city of that name beside it is matched to the city, and the area is left out. Where there is no such city (Kristiansand
    // Municipality is the only item for Kristiansand) the place keeps its item.
    if (item !== undefined && item[9].length === 0 && item[1] !== null && AREA_NAME.test(item[1])) {
      const city = sameCity(place, true);
      if (city !== undefined && city !== item) {
        unmatched.push(place);
        report.naturalEarthToArea += 1;
        continue;
      }
    }
    if (place[0] !== null && wikidata.has(place[0])) {
      // Two places naming one item: the more populous is kept.
      const other = ne.get(place[0]);
      if (other === undefined || (place[6] ?? 0) > (other[6] ?? 0)) ne.set(place[0], place);
      report.naturalEarthJoined += 1;
    } else unmatched.push(place);
  }
  // The places with no item of Wikidata's: matched to a city of the same country, near and of the same name.
  const only: NePlace[] = [];
  for (const place of unmatched) {
    const found = sameCity(place, false);
    if (found === undefined) only.push(place);
    else if (!ne.has(`Q${found[0]}`)) {
      ne.set(`Q${found[0]}`, place);
      report.naturalEarthMatchedByPlace += 1;
    }
  }

  // The figure of a city: Wikidata's best-ranked of the latest day (populationOf), but not one that is no count of the
  // city's own. A figure whose every reference is a web site's estimate (ESTIMATE_SITES), or that is its country's or more,
  // or within 95 % to 110 % of a first-level subdivision's where the city is neither that subdivision nor its capital nor of
  // its name (AREA_SHARE), or above a subdivision's, of any level, that it lies in, with that figure no older than the city's own
  // (SUBDIVISION_SHARE; NOT_INSIDE names the codes that are none of its), is left out, and the next figure of the best rank is used, else the latest of Wikidata's other
  // figures that is none of those (Mbabane's census figure of 2017, where the best-ranked is World Population Review's). A
  // figure set by hand (CITY_POPULATIONS, a census figure where Wikidata has none) comes before all of these. Wikidata's
  // method (P459) is not trusted to choose: World Population Review's figures are often called a census (Kumasi's), and
  // a city's census figures include its parts' (Riyadh's districts), so preferring a census figure over a later one took
  // a part's or an old figure for most of the 70 cities it would have changed.
  // Whether a figure is above the people of a subdivision the city lies in, of any level (SUBDIVISION_SHARE), with the day of the
  // figure, null where it has none: a subdivision's year is then no reason to set the rule aside.
  const aboveSubdivision = (id: string, subs: string[], capitalCodes: string[], country: string, en: string): ((value: number, day: string | null) => boolean) => {
    // Every subdivision the city lies in, of any level, with the people it had and the year of that figure.
    const notInside = NOT_INSIDE[id]?.codes ?? [];
    const inside = subs
      .filter((code) => code.startsWith(`${country}-`) && !notInside.includes(code))
      .flatMap((code) => {
        const area = input.areas?.get(code);
        if (area === undefined || area.population === null) return [];
        const own = capitalCodes.includes(code) || area.items.includes(id) || simple(area.en) === simple(en);

        return [{ people: area.population, year: area.year ?? null, share: own ? SUBDIVISION_SHARE_OWN : SUBDIVISION_SHARE }];
      });
    // A subdivision's figure older than the city's own statement does not count: the city may have grown since.
    const aboveInside = (value: number, day: string | null): boolean => inside.some(({ people, year, share }) => (day === null || year === null || year >= Number(day.slice(0, 4))) && value > share * people);

    return aboveInside;
  };
  const statementsOf = new Map(input.populations?.statements ?? []);
  const fromSite = (one: PopulationStatement): boolean => one[4].length > 0 && one[4].every((host) => ESTIMATE_SITES.has(host));
  const figureOf = (id: string, pops: [number, string | null][], subs: string[], capitalCodes: string[], country: string, en: string): { value: number; day: string | null; hand: boolean } | null => {
    const wrong = WRONG_POPULATIONS[id];
    // The figures left out for this item: the wrong one, and those refused as another city's (SAME_CENSUS_MIN).
    const out = new Set([wrong?.value, ...(input.refused?.[id] ?? [])]);
    const best = pops.filter(([value]) => !out.has(value));
    const hand = input.cityPopulations?.[id];
    if (hand !== undefined) {
      const given = populationOf(pops)?.value ?? null;
      if (given !== hand.wikidata) throw new Error(`CITY_POPULATIONS (scripts/city-populations.ts): ${id} replaces Wikidata's ${hand.wikidata}, but Wikidata's figure is now ${given}; look at it again`);
      report.figures.setByHand.push(id);

      return { value: hand.population, day: hand.date, hand: true };
    }
    const statements = statementsOf.get(Number(id.slice(1))) ?? [];
    // A city-state (Monaco, Vatican City) is its country's item.
    const nation = input.areas?.get(country);
    const countryPeople = nation === undefined || nation.items.includes(id) ? null : nation.population;
    const regions = subs
      .filter((code) => code.startsWith(`${country}-`) && levels.has(code) && !capitalCodes.includes(code))
      .flatMap((code) => {
        const area = input.areas?.get(code);

        return area === undefined || area.population === null || area.items.includes(id) || simple(area.en) === simple(en) ? [] : [area.population];
      });
    const aboveInside = aboveSubdivision(id, subs, capitalCodes, country, en);
    const whyTooBig = (value: number, day: string | null): "areaFigure" | "subdivisionFigure" | null =>
      (countryPeople !== null && value > countryPeople) || regions.some((people) => value >= AREA_SHARE[0] * people && value <= AREA_SHARE[1] * people) ? "areaFigure" : aboveInside(value, day) ? "subdivisionFigure" : null;
    const tooBig = (value: number, day: string | null): boolean => whyTooBig(value, day) !== null;
    const matching = (value: number, day: string | null): PopulationStatement[] => statements.filter((one) => one[0] === value && one[1] === day);
    let reason: "estimateSite" | "areaFigure" | "subdivisionFigure" | null = null;
    const kept = best.filter(([value, day]) => {
      const found = matching(value, day);
      if (found.length > 0 && found.every(fromSite)) {
        reason ??= "estimateSite";

        return false;
      }
      const large = whyTooBig(value, day);
      if (large !== null) {
        reason ??= large;

        return false;
      }

      return true;
    });
    let pick = populationOf(kept);
    // Set inside the filter above, which the compiler does not follow.
    const left = reason as "estimateSite" | "areaFigure" | "subdivisionFigure" | null;
    // A figure left out as wrong or refused (SAME_CENSUS_MIN), or by a rule above, goes to the next figure, as the rest do.
    if (left !== null || (pick === null && pops.length > 0 && best.length < pops.length)) {
      if (left !== null) report.figures[left].push(id);
      pick ??= populationOf(statements.filter((one) => !fromSite(one) && !tooBig(one[0], one[1]) && !out.has(one[0])).map((one): [number, string | null] => [one[0], one[1]]));
    }

    // IBGE's census over IBGE's older estimate: in Brazil Wikidata prefers the estimates of IBGE (2015 to 2021) to the 2022 census,
    // which has the normal rank. A statement of method census whose every reference is IBGE's (sidra.ibge.gov.br), with a day
    // newer than the pick's, wins over a pick that is an IBGE estimate (references all IBGE's), when it is the only such
    // statement of its day and passes the rules above. It must be within IBGE_CHANGE of the figure it replaces: else the build stops.
    if (pick !== null && pick.day !== null) {
      const now = statements.find((one) => one[0] === pick!.value && one[1] === pick!.day);
      if (now !== undefined && now[3] === "estimate" && fromIbge(now)) {
        const newer = statements.filter((one) => one[3] === "census" && fromIbge(one) && one[1] !== null && one[1] > pick!.day! && !tooBig(one[0], one[1]) && !out.has(one[0]));
        const latest = newer.map((one) => one[1]!).sort().at(-1);
        const found = newer.filter((one) => one[1] === latest);
        if (found.length === 1) {
          const ratio = found[0]![0] / pick.value;
          if (ratio < IBGE_CHANGE[0] || ratio > IBGE_CHANGE[1]) throw new Error(`IBGE_CHANGE (scripts/cities-config.ts): ${id} ${en}: IBGE's census figure ${found[0]![0]} (${found[0]![1]}) is ${ratio.toFixed(2)} times its estimate ${pick.value} (${pick.day}); look at it again`);
          report.figures.ibgeCensus.push(id);
          pick = { value: found[0]![0], day: found[0]![1] };
        }
      }
    }

    if (pick !== null && statements.some((one) => one[0] === pick!.value && one[1] === pick!.day && one[3] === "census")) input.onCensus?.({ id, country, value: pick.value, day: pick.day });

    return pick === null ? null : { ...pick, hand: false };
  };

  // 1. Every item that could be a city, with what the tiers and the capitals are decided from.
  const candidates: Candidate[] = [];
  for (const item of snapshot.items) {
    const [number, enLabel, jaLabel, nativeLabel, nativeLanguage, wikidataPoint, wikidataCountry, pops, subs, capitalCodes] = item;
    const place = ne.get(`Q${number}`);
    const en = ENGLISH_NAMES[`Q${number}`]?.en ?? enLabel ?? place?.[2] ?? place?.[1] ?? null;
    if (en === null) {
      report.leftOut.noName += 1;
      continue;
    }
    const point = wikidataPoint ?? (place === undefined ? null : ([place[4], place[5]] as [number, number]));
    if (point === null) {
      report.leftOut.noPoint += 1;
      continue;
    }
    // Hong Kong, Macau and Taiwan have codes of their own (HK, MO, TW): a place Wikidata puts in China but whose ISO
    // 3166-2 code is CN-HK, CN-MO or CN-TW is in that country. Wikidata gives most Dutch municipalities no country
    // (P17): the country of the ISO 3166-2 code it is in (NL-NB) is used then, else Natural Earth's.
    const westernSahara = point !== null && point[0] < WESTERN_SAHARA.north && subs.some((code) => WESTERN_SAHARA.codes.has(code)) && countries.has("EH") ? "EH" : undefined;
    const ownCode = westernSahara ?? subs.map((code) => SEPARATE_CODES[code]).find((alpha2) => alpha2 !== undefined && countries.has(alpha2));
    // The most specific code: one whose subdivision is another code's country ("DK-GL" beside "GL-AV") gives way to it.
    const prefixes = new Set(subs.map((code) => code.split("-")[0]!));
    const specific = subs.filter((code) => !prefixes.has(code.split("-")[1] ?? ""));
    const codeCountry = specific.map((code) => code.split("-")[0]!).find((alpha2) => countries.has(alpha2)) ?? null;
    const country = ownCode ?? wikidataCountry ?? codeCountry ?? (place?.[8] != null && countries.has(place[8]) ? place[8] : null);
    // A place given a country only by its code, whose figures are all dated more than 30 years ago, is a place of the
    // past (Szczecin's Śródmieście district of 1955-1976, counted in 1961): left out. A figure with no date may be new.
    if (ownCode === undefined && wikidataCountry === null && codeCountry !== null && country === codeCountry && pops.length > 0 && pops.every(([, day]) => day !== null && day < STALE_BEFORE)) {
      report.leftOut.noCountry += 1;
      continue;
    }
    if (country === null || !countries.has(country)) {
      report.leftOut.noCountry += 1;
      continue;
    }
    // An item named for an area or a unit, with no capital or Natural Earth place behind it, is not a city.
    if ((place === undefined && capitalCodes.length === 0 && AREA_NAME.test(en)) || NOT_CITIES[`Q${number}`] !== undefined) {
      report.leftOut.area += 1;
      continue;
    }
    if (ownCode !== undefined && wikidataCountry !== null && wikidataCountry !== ownCode) report.ownCountry[`${wikidataCountry} ${ownCode}`] = (report.ownCountry[`${wikidataCountry} ${ownCode}`] ?? 0) + 1;
    const wikidataPopulation = figureOf(`Q${number}`, pops, subs, capitalCodes, country, en);
    // Natural Earth's POP_MAX, which has no day, is held to the same rule against a subdivision's figure of any age: it is no figure of the city's own where it is above one (Damascus's 2,466,000 against Damascus Governorate's 1,754,000), and the city has none.
    const naturalEarth = place?.[6] ?? null;
    const naturalEarthKept = naturalEarth !== null && !aboveSubdivision(`Q${number}`, subs, capitalCodes, country, en)(naturalEarth, null);
    if (wikidataPopulation === null && naturalEarth !== null && !naturalEarthKept) report.figures.naturalEarthFigure.push(`Q${number}`);
    const population = wikidataPopulation?.value ?? (naturalEarthKept ? naturalEarth : null);
    // Natural Earth's Japanese name is used only where it is not hiragana for a place outside Japan (うーんルワバ for Umm Ruwaba): a sign of a machine's guess.
    const neJa = place?.[3] != null && (country === "JP" || !/\p{Script=Hiragana}/u.test(place[3])) ? place[3] : null;
    const written = JA_NAMES[`Q${number}`]?.ja ?? null;
    // A Japanese label that names another place is dropped, not replaced by a name of kuni's own (JA_WRONG).
    const ja = JA_WRONG[`Q${number}`] !== undefined ? null : (written ?? jaLabel ?? neJa);
    const native = nativeLabel !== null && nativeLabel !== en ? nativeLabel : null;
    const subdivision = [...new Set(subs)].filter((code) => code.startsWith(`${country}-`) && levels.has(code)).sort((a, b) => levels.get(a)! - levels.get(b)! || (a < b ? -1 : 1))[0] ?? null;
    // Bit 1: the Japanese name is Natural Earth's; 2: the population is; 4: the point is; 8: the Japanese name is written for this package (JA_NAMES);
    // 64: the population is set by hand from the census (CITY_POPULATIONS).
    const sources = (written !== null ? 8 : jaLabel === null && ja !== null ? 1 : 0) | (wikidataPopulation === null && population !== null ? 2 : 0) | (wikidataPoint === null ? 4 : 0) | (wikidataPopulation?.hand === true ? 64 : 0);
    candidates.push({
      number,
      en,
      ja,
      native,
      nativeLanguage: native === null ? null : nativeLanguage,
      point,
      country,
      population,
      populationDate: wikidataPopulation === null ? null : dateOf(wikidataPopulation.day),
      subdivision,
      codes: capitalCodes.filter((code) => (code.includes("-") ? known.has(code) : countries.has(code))),
      neKind: place?.[7] ?? null,
      sources,
      viaPlace: place !== undefined,
    });
  }
  // The places only Natural Earth has: a city of its own, with an id that starts "ne:" and Natural Earth's own number.
  for (const place of only) {
    const [, name, nameEn, nameJa, lat, lon, pop, kind, iso, neId] = place;
    if (iso === null || !countries.has(iso) || neId === null) {
      report.naturalEarthLeftOut.noCountry += 1;
      continue;
    }
    if (NOT_CITIES[`ne:${neId}`] !== undefined) {
      report.leftOut.area += 1;
      continue;
    }
    candidates.push({ number: `ne:${neId}`, en: nameEn ?? name, ja: nameJa, native: null, nativeLanguage: null, point: [lat, lon], country: iso, population: pop, populationDate: null, subdivision: null, codes: [], neKind: kind, sources: (nameJa === null ? 0 : 1) | (pop === null ? 0 : 2) | 4, viaPlace: true });
  }

  // 1b. A civil township is no city of its own. In the states where townships are units of a county with cities inside
  // them (CIVIL_TOWNSHIP_STATES), every township is left out: Kaw Township is round Kansas City, Thornton Township holds
  // South Holland, Harvey and more. Its id answers with the city of its own name in its state where there is one
  // (Liberty Township, Liberty; Lawrence Township, Lawrence), else the nearest city in its state within 15 km of a
  // quarter of its people or more, else with none. Elsewhere a township is the municipality people live in (Toms River,
  // New Jersey; Clinton Township, Michigan) and stays.
  const idOf = (one: Candidate): string => (typeof one.number === "number" ? `Q${one.number}` : one.number);
  const townships = candidates.filter((one) => one.country === "US" && one.codes.length === 0 && / Township$/.test(one.en) && one.subdivision !== null && CIVIL_TOWNSHIP_STATES.has(one.subdivision));
  const gone = new Set<Candidate>(townships);
  for (const township of townships) {
    const people = township.population ?? 0;
    const inState = candidates.filter((one) => !gone.has(one) && one.subdivision === township.subdivision && !/ Township$/.test(one.en));
    const base = simple(township.en.replace(/ (City )?Township$/, ""));
    const named = inState.filter((one) => simple(one.en) === base).sort((a, b) => km(a.point, township.point) - km(b.point, township.point))[0];
    const near = inState.filter((one) => (one.population ?? 0) >= people * 0.25 && km(one.point, township.point) < 15).sort((a, b) => km(a.point, township.point) - km(b.point, township.point))[0];
    const city = named ?? near;
    report.townshipCities[idOf(township)] = city === undefined ? null : idOf(city);
  }
  report.leftOut.township = gone.size;
  // 1c. Units and parts of a city that are no city of their own (not a capital): a county, a subdistrict, a microdistrict,
  // a raion, a governorate, a territory, a region, an area, a district; a part of a city ("seventh sector of Marseille",
  // "Zone 7 of Milan", "Municipality 4 of Naples", "North borough of Brescia"); and a municipality where a town of its
  // own name stands within 25 km (Kodad municipality beside Kodad). A municipality with no town apart is the place
  // people live (Bærum, Ilam) and stays. A unit named only in brackets is a town's ("Mengcun Town (Mengcun County)").
  // Its id answers with the town of its own name, else the city it is a part of, else a city within 3 km (Jiaojiang
  // District, Taizhou), else the biggest within 15 km of twice its people (Xətai raion, Baku), else none (Arkansas
  // Territory). A capital, a place Natural Earth names and a town told apart by a comma ("Paxtaobod, Andijan Region") stay.
  const unitGone = new Set<Candidate>();
  for (const one of candidates) {
    if (gone.has(one) || one.codes.length > 0 || one.en.includes(",") || ENGLISH_NAMES[idOf(one)] !== undefined) continue;
    const plain = one.en.replace(/\s*\([^)]*\)\s*/g, " ").trim();
    const partOf = /^(?:(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) sector|Zone \d+|Municipality \d+|(?:North|South|East|West|Central) borough) of (.+)$/i.exec(plain)?.[1] ?? null;
    // "London Borough of Ealing" is a unit of London, as "Ealing Borough" would be.
    const unit = UNIT_WORD.test(plain) || /^(London|Royal) Borough of /.test(plain);
    const municipality = /\sMunicipality$/i.test(plain);
    if (partOf === null && !unit && !municipality) continue;
    const base = simple(plain.replace(UNIT_WORD, "").replace(/\sMunicipality$/i, "").trim());
    const near = candidates.filter((other) => other !== one && other.country === one.country && !gone.has(other) && !unitGone.has(other) && !UNIT_WORD.test(other.en));
    const named = near.filter((other) => simple(other.en) === base && km(other.point, one.point) < 25).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    if (municipality && !unit && partOf === null && named === undefined) continue;
    const whole = partOf === null ? undefined : near.filter((other) => simple(other.en) === simple(partOf) && km(other.point, one.point) < 40).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    const beside = near.filter((other) => km(other.point, one.point) < 3).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    // A district of a great city: the city that holds it, the biggest within 15 km of twice its people (Xətai raion, Baku).
    const around = near.filter((other) => km(other.point, one.point) < 15 && (other.population ?? 0) >= 2 * (one.population ?? 0)).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    const city = named ?? whole ?? beside ?? around;
    // A unit Natural Earth names, with no city apart, is its town as Natural Earth has it (Yishui County is Yishui): the
    // town's name, point and people, and Natural Earth's Japanese name of the town where it has one.
    if (city === undefined && one.neKind !== null) {
      const place = typeof one.number === "number" ? ne.get(`Q${one.number}`) : naturalEarth.places.find((other) => `ne:${other[9]}` === one.number);
      const town = place === undefined ? undefined : [place[2], place[1]].find((name) => name !== null && !UNIT_WORD.test(name) && !/\sMunicipality$/i.test(name));
      if (place !== undefined && town !== undefined && town !== null) {
        // Natural Earth's Japanese name of the unit (沂水県, フラルキ区) is not the town's: none then.
        const ja = place[3] !== null && !/[県区郡州省]$/.test(place[3]) && (one.country === "JP" || !/\p{Script=Hiragana}/u.test(place[3])) ? place[3] : null;
        Object.assign(one, { en: town, ja, native: null, nativeLanguage: null, point: [place[4], place[5]], population: place[6] ?? one.population, populationDate: place[6] === null ? one.populationDate : null, sources: (one.sources & 8) | (ja === null ? 0 : 1) | (place[6] === null ? one.sources & 2 : 2) | 4 });
        report.unitTowns += 1;
        continue;
      }
      // Natural Earth's own name is the unit's too: it is kept as Natural Earth names it.
      if (place !== undefined) continue;
    }
    unitGone.add(one);
    report.townshipCities[idOf(one)] = city === undefined ? null : idOf(city);
  }
  report.leftOut.area += unitGone.size;
  for (let at = candidates.length - 1; at >= 0; at -= 1) if (unitGone.has(candidates[at]!)) candidates.splice(at, 1);
  // 1d. Land, not a town (ISLAND, LAND_KM): an atoll, a reef island or an archipelago that is no capital is left out; so is
  // an island where a capital, or a town of its name that is a city here, stands within 15 km. Its id answers with that
  // town, else the nearest capital within 15 km, else none. An island with no town on it (Providenciales, the Turks and Caicos' largest) stays.
  const landOf = new Map<number, string>();
  for (const [klass, list] of Object.entries(input.populations?.land ?? {})) for (const number of list) if (klass !== ISLAND || !landOf.has(number)) landOf.set(number, klass);
  const landGone = new Set<Candidate>();
  for (const one of candidates) {
    const klass = typeof one.number === "number" ? landOf.get(one.number) : undefined;
    if (klass === undefined || one.codes.length > 0) continue;
    const towns = candidates
      .filter((other) => other !== one && other.country === one.country && !(typeof other.number === "number" && landOf.has(other.number)) && (other.codes.length > 0 || (other.population ?? 0) >= FLOOR) && km(other.point, one.point) < LAND_KM)
      .sort((a, b) => km(a.point, one.point) - km(b.point, one.point));
    const town = towns.find((other) => simple(other.en) === simple(one.en)) ?? towns.find((other) => other.codes.length > 0);
    if (klass === ISLAND && town === undefined) continue;
    landGone.add(one);
    report.figures.land.push(idOf(one));
    report.townshipCities[idOf(one)] = town === undefined ? null : idOf(town);
  }
  report.leftOut.area += landGone.size;
  for (let at = candidates.length - 1; at >= 0; at -= 1) if (landGone.has(candidates[at]!)) candidates.splice(at, 1);
  for (let at = candidates.length - 1; at >= 0; at -= 1) if (gone.has(candidates[at]!)) candidates.splice(at, 1);

  // 2. The same city under two items (Tokyo is Q1490 and Q7473516): one name, one country, within 15 km, one of them big. The
  // one kept is the one with a capital behind it, else Natural Earth's, else the most populous, else the lowest number.
  const rank = (one: Candidate): number[] => [one.codes.some((code) => !code.includes("-")) || one.neKind === "Admin-0 capital" ? 0 : 1, one.viaPlace ? 0 : 1, -(one.population ?? 0), typeof one.number === "number" ? one.number : Infinity];
  const better = (a: Candidate, b: Candidate): boolean => {
    const x = rank(a);
    const y = rank(b);
    for (let at = 0; at < x.length; at += 1) if (x[at] !== y[at]) return x[at]! < y[at]!;

    return false;
  };
  const dropped = new Set<Candidate>();
  const groups = new Map<string, Candidate[]>();
  for (const one of candidates) {
    const key = `${one.country}|${simple(one.en)}`;
    groups.set(key, [...(groups.get(key) ?? []), one]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const one of group) {
      for (const other of group) {
        if (one === other || dropped.has(one) || dropped.has(other) || km(one.point, other.point) >= 15 || Math.max(one.population ?? 0, other.population ?? 0) < 100000) continue;
        dropped.add(better(one, other) ? other : one);
      }
    }
  }
  report.leftOut.duplicate = dropped.size;
  const kept = candidates.filter((one) => !dropped.has(one));

  // 3. The capitals. A country has one national capital. The items Wikidata names as its capital (P36 of the country) are the
  // candidates, but not an item that is the capital of its own country (Djibouti is not the capital of Anguilla, though a
  // former country that held the code AI said so); only where Wikidata names none are Natural Earth's capitals of the country
  // the candidates. Among them the one is chosen that kuni's own list of countries names as the capital, else Natural Earth's
  // "Admin-0 capital", else the most populous. The other candidates are alternates. A capital of a subdivision needs the code of
  // one kuni lists. Every capital says what it is the capital of.
  const viaWikidata = new Map<string, Candidate[]>();
  const viaNaturalEarth = new Map<string, Candidate[]>();
  for (const one of kept) {
    for (const code of new Set(one.codes.filter((code) => !code.includes("-")))) viaWikidata.set(code, [...(viaWikidata.get(code) ?? []), one]);
    if (one.neKind === "Admin-0 capital" || one.neKind === "Admin-0 capital alt") viaNaturalEarth.set(one.country, [...(viaNaturalEarth.get(one.country) ?? []), one]);
  }
  const ownCapital = (one: Candidate): boolean => (viaWikidata.get(one.country) ?? []).includes(one);
  const nationalOf = new Map<string, Candidate>();
  const alternates = new Map<Candidate, Set<string>>();
  for (const code of new Set([...viaWikidata.keys(), ...viaNaturalEarth.keys()])) {
    let list = (viaWikidata.get(code) ?? []).filter((one) => one.country === code || !ownCapital(one));
    if (list.length === 0) list = viaNaturalEarth.get(code) ?? [];
    if (list.length === 0) continue;
    const name = input.capitalNames?.get(code);
    const named = name === undefined ? [] : list.filter((one) => simple(one.en) === simple(name));
    const main = list.filter((one) => one.neKind === "Admin-0 capital");
    const pool = named.length > 0 ? named : main.length > 0 ? main : list;
    const chosen = [...pool].sort((a, b) => (b.population ?? 0) - (a.population ?? 0) || (typeof a.number === "number" ? a.number : Infinity) - (typeof b.number === "number" ? b.number : Infinity))[0]!;
    nationalOf.set(code, chosen);
    for (const one of list) if (one !== chosen) alternates.set(one, new Set([...(alternates.get(one) ?? []), code]));
  }

  const rows: CityRow[] = [];
  // The urban area each city heads, where its country has an official source (areaSourceOf).
  const urban = input.urban;
  const owned = urban === undefined ? { heads: new Map<Candidate, Metro>(), named: new Map<Candidate, Candidate>(), unmatched: [] } : urbanAreas(kept, urban, input.statcan, input.oecdNames ?? {});
  report.areasUnmatched = owned.unmatched;
  const rowOf = new Map<Candidate, CityRow>();
  const officialIn = new Map<string, [Candidate, Metro][]>();
  for (const [one, metro] of owned.heads) officialIn.set(one.country, [...(officialIn.get(one.country) ?? []), [one, metro]]);
  for (const one of kept) {
    const national = [...nationalOf].filter(([, chosen]) => chosen === one).map(([code]) => code);
    const alternate = [...(alternates.get(one) ?? [])].filter((code) => nationalOf.get(code) !== one);
    const subdivisionCodes = one.codes.filter((code) => code.includes("-"));
    const subdivisionCapital = subdivisionCodes.length > 0 ? subdivisionCodes : [];
    let capital: 0 | 1 | 2 | 3 = 0;
    let capitalOf: string[] = [];
    if (national.length > 0) {
      capital = 1;
      capitalOf = national;
      report.capitals.national += 1;
    } else if (alternate.length > 0) {
      capital = 3;
      capitalOf = [...alternate, ...subdivisionCapital];
      report.capitals.alternate += 1;
    } else if (subdivisionCapital.length > 0) {
      capital = 2;
      capitalOf = subdivisionCapital;
      report.capitals.subdivision += 1;
    } else if (one.neKind !== null && /^Admin-1 (region )?capital$|^Admin-0 region capital$/.test(one.neKind)) {
      // Natural Earth calls it the capital of a subdivision but names none kuni lists: not a capital here.
      report.capitals.droppedWithoutCode += 1;
    }
    const population = one.population;
    if (capital === 0 && (population === null || population < FLOOR)) {
      if (population === null) report.leftOut.noPopulation += 1;
      else report.leftOut.belowFloor += 1;
      continue;
    }
    // The national capital of a territory with a code of its own (Gibraltar, GI) is in that country, whatever Wikidata's P17 says (GB).
    const country = capital === 1 && !national.includes(one.country) ? national[0]! : one.country;
    const subdivisionOf = country === one.country ? one.subdivision : null;
    // The urban area the city heads, by its country's source; where it heads none in a country with official areas,
    // Wikidata's metro where it is bigger than the city (an estimate); in a country with none, the city's own figure,
    // an estimate too (bit 16).
    const source = areaSourceOf(country, urban);
    const official = owned.heads.get(one);
    let metro = official ?? (typeof one.number === "number" ? metroOf(one.number, population, one.en, country, subdivisionOf) : null);
    // Wikidata's metro of a city near a bigger official area is mostly inside it (Kyoto's and Kobe's, in Osaka's): the
    // people would be counted twice, so the city ranks by its own figure.
    if (official === undefined && metro !== null && (source === "statcan" || source === "census" || source === "oecd")) {
      const point = one.point;
      if ((officialIn.get(country) ?? []).some(([other, area]) => area.population > metro!.population && km(other.point, point) <= 60)) metro = null;
    }
    // Bit 16: the figure the city ranks by is an estimate (its own, or Wikidata's metro, in a country with no official
    // areas for it). Bit 32: in China and India, a city below the census list, ranked after it.
    const ownEstimate = official === undefined && urban !== undefined && (source === "wikidata" || source === "facts") ? 16 : 0;
    const afterList = official === undefined && urban !== undefined && source === "facts" ? 32 : 0;
    const row: CityRow = [one.number, rounded(one.point[0]), rounded(one.point[1]), population, one.populationDate, country, subdivisionOf, one.en, one.ja, one.native, one.native === null ? null : one.nativeLanguage, capital, capitalOf.length === 0 ? null : [...new Set(capitalOf)].sort().join(" "), one.sources | ownEstimate | afterList];
    const full: CityRow = metro === null ? row : ([...row, metro.id, metro.en, metro.population, metro.date] as CityRow);
    if (metro !== null) report.withMetro += 1;
    rows.push(full);
    rowOf.set(one, full);
  }
  // A city that heads no area of its own but lies inside another city's is ranked after every city that heads one. It is
  // inside: where INSIDE_AREAS sets it (Ecatepec in Mexico City's, Niterói in Rio de Janeiro's, Thane in Mumbai's);
  // where the Census Bureau names it in that city's area (Fort Worth in Dallas-Fort Worth-Arlington); in Canada, where
  // Statistics Canada lists it among the area's municipalities (Mississauga, Brampton); else where it lies within 10 km
  // plus 5 km for each square root of a million people of the nearest city whose area holds three times its own people
  // or more (Newark, 15 km from New York City), or, in a country with no areas, whose own figure of a million or more
  // does (Bangkok's districts). A city of a million people or more is
  // never put inside another's for being near it (Yokohama, Kobe, Kyoto rank by their own). Its row holds that city's id.
  // In China and India, a city with no census urban figure ranks after the cities that have one (bit 32 of its sources).
  if (urban !== undefined) {
    const headOfArea = new Map<string, Candidate>();
    for (const [one, metro] of owned.heads) headOfArea.set(String(metro.id), one);
    const memberOf = new Map<string, string>();
    for (const [name, dguid, area] of urban.statcan.members) memberOf.set(`${PROVINCE_NUMBERS[dguid.slice(9, 11)] ?? ""} ${simple(name)}`, `statcan:${area}`);
    const headsIn = new Map<string, [Candidate, Metro][]>();
    for (const [one, metro] of owned.heads) if (rowOf.has(one)) headsIn.set(one.country, [...(headsIn.get(one.country) ?? []), [one, metro]]);
    const byNumber = new Map(kept.map((one) => [one.number, one]));
    const indexOf = new Map(rows.map((row, at) => [row, at]));
    // In a country with no areas, the cities of a million people or more by their own figure.
    const bigIn = new Map<string, [Candidate, number][]>();
    for (const [one, row] of rowOf) if ((row[3] ?? 0) >= 1e6) bigIn.set(one.country, [...(bigIn.get(one.country) ?? []), [one, row[3]!]]);
    for (const [one, row] of rowOf) {
      if (owned.heads.has(one)) continue;
      const source = areaSourceOf(row[5], urban);
      const own = row[3] ?? 0;
      const set = input.insideAreas?.[idOf(one)] ?? (row[6] === null ? undefined : input.insideSubdivisions?.[row[6]]);
      let head: Candidate | undefined = set === undefined ? undefined : byNumber.get(set);
      if (head === undefined) head = owned.named.get(one);
      if (head === undefined && row[5] === "CA") {
        const area = [...nameKeys(one)].map((key) => memberOf.get(`${row[6] ?? ""} ${key}`)).find((found) => found !== undefined);
        head = area === undefined ? undefined : headOfArea.get(area);
      }
      if (head === undefined && own < 1e6) {
        // The nearest city whose figure (its area's, or in a country with none its own of a million or more) is three
        // times this one's, within 10 km plus 5 km for each square root of a million of it.
        const pool = source === "wikidata" ? (bigIn.get(one.country) ?? []) : (headsIn.get(one.country) ?? []).map(([other, metro]): [Candidate, number] => [other, metro.population]);
        head = pool
          .filter(([other, figure]) => other !== one && figure >= 3 * own && km(other.point, one.point) <= 10 + 5 * Math.sqrt(figure / 1e6))
          .sort((a, b) => km(a[0].point, one.point) - km(b[0].point, one.point))[0]?.[0];
      }
      if (head === undefined || head === one || !rowOf.has(head)) {
        if (row[13] & 32) report.withoutUrbanFigure += 1;
        continue;
      }
      rows[indexOf.get(row)!] = [...row.slice(0, 14), head.number] as unknown as CityRow;
      report.inMetroOf += 1;
    }
  }
  report.naturalEarthOnly = rows.filter((row) => typeof row[0] === "string").length;
  rows.sort(byRank);

  // 4. The tiers: every capital of any size; and by population, every city (capitals included) in the range.
  const tiers: Record<TierName, CityRow[]> = { capitals: [], "1m": [], "100k": [], "15k": [] };
  for (const row of rows) {
    const population = row[3] ?? 0;
    const names: TierName[] = [...(row[11] !== 0 ? (["capitals"] as const) : []), ...(population >= 1000000 ? (["1m"] as const) : population >= 100000 ? (["100k"] as const) : population >= FLOOR ? (["15k"] as const) : [])];
    for (const name of names) {
      tiers[name].push(row);
      const stats = report.tiers[name];
      stats.cities += 1;
      if (row[8] !== null) stats.ja += 1;
      if (row[13] & 1) stats.jaFromNaturalEarth += 1;
      if (row[13] & 2) stats.populationFromNaturalEarth += 1;
    }
    report.total += 1;
    if (row[13] & 1) report.jaFromNaturalEarth += 1;
    if (row[13] & 2) report.populationFromNaturalEarth += 1;
    if (row[8] === null) report.withoutJa += 1;
    if (row[9] === null) report.withoutNative += 1;
    if (row[6] === null) report.withoutSubdivision += 1;
  }

  return { rows, tiers, report };
};

type BuildInput = Parameters<typeof buildCitiesOnce>[0];
const buildCities = (input: Omit<BuildInput, "onCensus" | "refused">): ReturnType<typeof buildCitiesOnce> => {
  const picks: { id: string; country: string; value: number; day: string | null }[] = [];
  const first = buildCitiesOnce({ ...input, onCensus: (pick) => picks.push(pick) });
  const present = new Set(first.rows.map((row) => `Q${row[0]}`));
  const groups = new Map<string, typeof picks>();
  for (const pick of picks) if (pick.value >= SAME_CENSUS_MIN && present.has(pick.id)) groups.set(`${pick.country} ${pick.value}`, [...(groups.get(`${pick.country} ${pick.value}`) ?? []), pick]);
  // A confirmed identical figure (the build passes SAME_CENSUS_CONFIRMED) is kept for each of its cities; one that is no longer in the data stops the build.
  const confirmed = new Set<string>();
  for (const [key, entry] of Object.entries(input.confirmed ?? {})) {
    for (const id of entry.ids) {
      const found = picks.find((pick) => pick.id === id && pick.value === entry.value && pick.day?.startsWith(entry.day));
      if (found === undefined || !present.has(id)) throw new Error(`SAME_CENSUS_CONFIRMED (scripts/cities-config.ts): ${key}: ${id} no longer has the census figure ${entry.value} of ${entry.day}; look at it again`);
      confirmed.add(`${id} ${entry.value}`);
    }
  }
  // Two items near each other are one place (a city and its municipality): only those far apart are two cities.
  const at = new Map(first.rows.map((row) => [`Q${row[0]}`, [row[1], row[2]] as [number, number]]));
  const same = [...groups.values()]
    .map((group) => group.filter((pick) => !confirmed.has(`${pick.id} ${pick.value}`)))
    .map((group) => group.filter((pick) => group.some((other) => km(at.get(pick.id)!, at.get(other.id)!) >= SAME_CENSUS_KM)))
    .filter((group) => group.length > 1);
  if (same.length === 0) return first;
  // The statement a city has before the shared one, the latest day's, and whether it is within SAME_CENSUS_LEAD of the shared figure.
  const statementsOf = new Map(input.populations?.statements ?? []);
  const leads = (pick: (typeof picks)[number]): boolean => {
    const before = (statementsOf.get(Number(pick.id.slice(1))) ?? []).filter((one) => one[1] !== null && pick.day !== null && one[1] < pick.day);
    const latest = before.map((one) => one[1]!).sort().at(-1);
    const near = before.filter((one) => one[1] === latest).map((one) => Math.max(pick.value, one[0]) / Math.min(pick.value, one[0]));

    return near.length > 0 && Math.min(...near) <= SAME_CENSUS_LEAD;
  };
  const refused: Record<string, number[]> = {};
  const named = same.map((group) => {
    const leading = group.filter(leads);
    const keeper = leading.length === 1 ? leading[0]! : null;
    for (const pick of group) if (pick !== keeper) refused[pick.id] = [...(refused[pick.id] ?? []), pick.value];

    return { country: group[0]!.country, value: group[0]!.value, day: group[0]!.day, ids: group.map((pick) => pick.id), kept: keeper === null ? null : keeper.id };
  });
  const second = buildCitiesOnce({ ...input, refused });
  second.report.sameCensus = named;

  return second;
};

export { buildCities, byRank, km };
export type { MetrosSnapshot, StatcanSnapshot, CitiesSnapshot, NaturalEarthFile, PopulationsSnapshot, PopulationStatement, Report, TierName, UrbanSnapshot, Metro };
