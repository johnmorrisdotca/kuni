// The generated data files keep each country and each subdivision as a short row rather than an object, so
// that a page importing one country's subdivisions carries a couple of kilobytes and not five. These turn a
// row back into the object the lookups hand out. Pure: the same row always makes an equal object.

import { SUBDIVISION_TAGS } from "./data/place-tags.data";
import type { PlaceTagId } from "./tags";
import type { Continent, Country, CountryStatus, GroupingKind, GroupingStatus, LatLon, Subdivision, SubdivisionFacts, SubdivisionType } from "./types";

// [alpha2, alpha3, numeric, en, ja, local, shortEn, shortJa, reading, continent, subregion, callingCode,
//  currencies, tld, capital, capitalJa, zones, languages, subdivisionType, aliases, ioc, kind]
// Lists of codes are one string with spaces between; aliases are one string with "|" between; an absent
// value is null. The last element is present only for a user-assigned code.
type CountryRow = readonly [
  string,
  string,
  string,
  string,
  string,
  string | null,
  string | null,
  string | null,
  string | null,
  Continent,
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
  SubdivisionType | null,
  string | null,
  string | null,
  "user"?,
];

// One country's subdivisions as text, a line each: shortCode|en|ja|type|parent|reading|former|formerNames|aliases, where type is an
// index into the table's types, parent is the shortCode of the subdivision it is inside, former is the
// shortCodes CLDR has retired for it with spaces between, formerNames is its old names with ";" between, aliases is other English names to find it by with ";" between, and an absent value is empty (trailing ones are left off). Text rather than arrays because it is a third smaller, and Japan's
// 47 prefectures then fit in about 3 KB with the code that reads them.
interface SubdivisionTable {
  country: string;
  types: readonly SubdivisionType[];
  tags: readonly (readonly PlaceTagId[])[]; // Indexed the same way as types.
  typesJa: readonly (string | null)[]; // The Japanese word each type's names end in, where they all agree
  rows: string;
}

const FIELD = "|";
const LINE = "\n";

const FIRST_INDICATOR = 0x1f1e6;
const LETTER_A = 65;

// The flag emoji of an alpha-2 code: two regional-indicator symbols, one for each letter.
const flagOf = (alpha2: string): string =>
  String.fromCodePoint(FIRST_INDICATOR + alpha2.charCodeAt(0) - LETTER_A, FIRST_INDICATOR + alpha2.charCodeAt(1) - LETTER_A);

const listOf = (text: string | null, separator: string): string[] | undefined =>
  text === null ? undefined : text.split(separator);

// What a code that is not a member of the United Nations is: its status, its sovereign and its type, as
// scripts/build-data.ts writes them in STATUS_ROWS (alpha2|letter|sovereign|type index, trailing empties left off).
interface CountryStanding {
  status: CountryStatus;
  sovereign?: string;
  type?: { en: string; ja: string | null };
}

const STATUS_LETTERS: Readonly<Record<string, CountryStatus>> = { o: "un-observer", t: "territory", s: "special-region", d: "disputed", u: "uninhabited" };

const expandStandings = (rows: string, types: readonly (readonly [string, string | null])[]): Map<string, CountryStanding> => {
  const out = new Map<string, CountryStanding>();
  for (const line of rows.split(LINE)) {
    const [alpha2, letter, sovereign = "", type = ""] = line.split(FIELD);
    const standing: CountryStanding = { status: STATUS_LETTERS[letter] };
    if (sovereign !== "") standing.sovereign = sovereign;
    if (type !== "") standing.type = { en: types[Number(type)][0], ja: types[Number(type)][1] };
    out.set(alpha2, standing);
  }

  return out;
};

const expandCountry = (row: CountryRow, tags: readonly PlaceTagId[], standing?: CountryStanding): Country => {
  const [alpha2, alpha3, numeric, en, ja, local, shortEn, shortJa, reading, continent, subregion, calling] = row;
  const [, , , , , , , , , , , , currencies, tld, capital, capitalJa, zones, languages, subdivisionType, aliases, ioc, kind] = row;
  const country: Country = {
    alpha2,
    tags,
    alpha3,
    numeric,
    kind: kind ?? "iso",
    name: local === null ? { en, ja } : { en, ja, local },
    flag: flagOf(alpha2),
    continent,
    status: standing?.status ?? "un-member",
  };
  if (shortEn !== null || shortJa !== null) {
    country.shortName = {};
    if (shortEn !== null) country.shortName.en = shortEn;
    if (shortJa !== null) country.shortName.ja = shortJa;
  }
  if (reading !== null) country.reading = reading;
  if (subregion !== null) country.subregion = subregion;
  if (calling !== null) country.callingCode = calling;
  if (currencies !== null) country.currency = listOf(currencies, " ");
  if (tld !== null) country.tld = tld;
  if (capital !== null && capitalJa !== null) country.capital = { en: capital, ja: capitalJa };
  if (zones !== null) country.zones = listOf(zones, " ");
  if (languages !== null) country.languages = listOf(languages, " ");
  if (subdivisionType !== null) country.subdivisionType = subdivisionType;
  if (aliases !== null) country.aliases = listOf(aliases, "|");
  if (ioc !== null) country.ioc = ioc;
  if (standing?.sovereign !== undefined) country.sovereign = standing.sovereign;
  if (standing?.type !== undefined) country.type = standing.type;

  return country;
};

// Frozen, list and objects alike: the lists are shared by every caller, so none may change them.
const expandSubdivisions = (table: SubdivisionTable): readonly Subdivision[] => {
  const freeze = Object.freeze;
  const { country } = table;
  const tagsByType = table.tags.map((tags) => freeze([...tags]));
  const rows = table.rows.split(LINE).map((line) => line.split(FIELD));
  const parents = new Map<string, string>(rows.map((row) => [row[0], row[4] ?? ""]));
  const levelOf = (shortCode: string): 1 | 2 | 3 => {
    const parent = parents.get(shortCode) ?? "";
    if (!parent) return 1;

    return parents.get(parent) ? 3 : 2;
  };
  const list = rows.map(([shortCode, en, ja, type, parent, reading, former, formerNames, aliases]) => {
    const subdivision: Subdivision = {
      code: `${country}-${shortCode}`,
      country: country,
      shortCode,
      type: type ? table.types[Number(type)] : null,
      tags: type ? tagsByType[Number(type)] : SUBDIVISION_TAGS,
      level: levelOf(shortCode),
      name: freeze({ en, ja: ja || null }),
    };
    if (parent) subdivision.parent = `${country}-${parent}`;
    if (reading) subdivision.reading = reading;
    if (former) subdivision.formerCodes = freeze(former.split(" ").map((short) => `${country}-${short}`));
    if (formerNames) subdivision.formerNames = freeze(formerNames.split(";"));
    if (aliases) subdivision.aliases = freeze(aliases.split(";"));

    return freeze(subdivision);
  });

  return freeze(list);
};

// [alpha2, population, populationYear (0 for the World Bank's year, which /facts names once; Wikidata's own year otherwise), areaKm2, areaYear, areaOf, lat, lon, capitalLat, capitalLon, borders,
//  drivingSide, conventions, capitalZone], written by scripts/build-data.ts. Trailing nulls are left off. areaOf is "L" for a
// figure for the land alone; borders is one string of codes with spaces between; drivingSide is "L" or "R";
// conventions lists, with spaces between, only the CLDR values that are not the world's default (mon, metric, A4, h23).
type FactsRow = readonly [string, ...(string | number | null)[]];

// [alpha2, [[en, ja, role, note], ...]], written by scripts/build-data.ts from scripts/capitals-config.ts: a country's capitals
// in the order of its table, the note null where there is none.
type CapitalsRow = readonly [string, readonly (readonly [string, string, string, string | null])[]];

// One country's subdivision facts as text, a line each: shortCode|capitalEn|capitalJa|capitalReading|capitalLat|
// capitalLon|population|populationYear|areaKm2|areaYear|lat|lon, an absent value empty and trailing ones left off.
interface SubdivisionFactsTable {
  country: string;
  rows: string;
}

// Frozen, list and objects alike.
const expandSubdivisionFacts = (table: SubdivisionFactsTable): readonly SubdivisionFacts[] => {
  const number = (text: string | undefined): number | null => (text === undefined || text === "" ? null : Number(text));
  const point = (lat: string | undefined, lon: string | undefined): LatLon | null => {
    const [a, b] = [number(lat), number(lon)];

    return a === null || b === null ? null : Object.freeze({ lat: a, lon: b });
  };
  const list = table.rows.split(LINE).map((line) => {
    const [shortCode, capitalEn = "", capitalJa = "", reading = "", capitalLat, capitalLon, population, populationYear, area, areaYear, lat, lon] = line.split(FIELD);
    let capital: SubdivisionFacts["capital"] = null;
    if (capitalEn !== "") {
      const named: { en: string; ja: string | null; reading?: string } = { en: capitalEn, ja: capitalJa === "" ? null : capitalJa };
      if (reading !== "") named.reading = reading;
      capital = Object.freeze(named);
    }

    return Object.freeze({
      code: `${table.country}-${shortCode}`,
      capital,
      capitalPoint: point(capitalLat, capitalLon),
      population: number(population),
      populationYear: number(populationYear),
      areaKm2: number(area),
      areaYear: number(areaYear),
      point: point(lat, lon),
    } satisfies SubdivisionFacts);
  });

  return Object.freeze(list);
};

// A grouping as scripts/build-data.ts writes it: members as a list of codes, each membership period as
// [code, since, until], and the source as [name, url, licence]; src/groupings.ts makes the public object.
interface GroupingRow {
  id: string;
  kind: GroupingKind;
  en: string;
  ja: string;
  reading?: string;
  otherNames?: readonly { en: string; ja: string; reading?: string }[];
  shortEn?: string;
  shortJa?: string;
  country?: string;
  parent?: string;
  sets?: readonly string[];
  members: readonly string[];
  periods?: readonly (readonly [string, string | null, string | null])[];
  others?: readonly (readonly [string, GroupingStatus])[];
  definition: string;
  note?: string;
  source: readonly [string, string, string];
  asOf: string;
}

// A withdrawn country as scripts/build-data.ts writes it (src/withdrawn.ts makes the public object).
interface WithdrawnRow {
  code: string;
  alpha2: string;
  alpha3: string | null;
  numeric: string | null;
  en: string;
  ja: string | null;
  since: string;
  until: string;
  successors: readonly string[];
  reusedBy: string | null;
}

// A place outside ISO 3166-1 as scripts/build-data.ts writes it (src/reserved.ts makes the public object).
interface ReservedRow {
  id: string;
  code: string | null;
  alpha3: string | null;
  kind: "iso-reserved" | "user-assigned" | "de-facto";
  en: string;
  ja: string | null;
  status: "territory" | "disputed" | "uninhabited";
  parent: string | null;
  subdivisions: readonly string[];
  until: string | null;
  source: readonly [string, string];
}

// [alpha2, inception year, inception day, official languages, largest city's id, its English name, its Japanese name],
// written by scripts/build-data.ts. The languages are one string with spaces between; trailing nulls are left off.
type TriviaRow = readonly [string, ...(string | number | null)[]];
export { expandCountry, expandStandings, expandSubdivisionFacts, expandSubdivisions, flagOf };
export type { CapitalsRow, CountryRow, FactsRow, GroupingRow, ReservedRow, SubdivisionFactsTable, TriviaRow, SubdivisionTable, WithdrawnRow };
