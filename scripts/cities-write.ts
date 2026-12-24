// What the build of /cities writes: the data files of the tiers and countries, their entries and loaders, the index of
// ids and docs/cities.md, from the rows scripts/cities.ts makes.

import type { CityRow } from "../src/city-rows.ts";
import { fold } from "../src/fold.ts";
import { readingOfName } from "../src/ja-reading.ts";
import { START_KEYS, startKeys } from "../src/city-start.ts";
import type { CityFact, CityFactsReport } from "./city-facts.ts";
import { ELEVATION_MAX, ELEVATION_MIN, ELEVATION_SPREAD, NEAR_KM, OUTLIER_AGREE, OUTLIER_KM, OUTLIER_METRES, OUTLIER_MINIMUM } from "./city-facts.ts";
import type { TierName, CitiesSnapshot, NaturalEarthFile, Report, } from "./cities.ts";
import { LAND_KM, } from "./cities-config.ts";

const TIER_FILES: Record<TierName, { fn: string; constant: string; what: string; file: boolean }> = {
  capitals: { fn: "capitalCities", constant: "CAPITAL_CITY_ROWS", what: "every capital, of a country or of a subdivision, of any size", file: true },
  "1m": { fn: "cities1m", constant: "CITY_1M_ROWS", what: "the cities of a million people or more (capitals too)", file: true },
  "100k": { fn: "cities100k", constant: "CITY_100K_ROWS", what: "the cities of 100,000 to a million people (capitals too)", file: true },
  "15k": { fn: "cities15k", constant: "CITY_15K_ROWS", what: "the cities of 15,000 to 100,000 people (capitals too); from the countries' own files, not a file of its own", file: false },
};

// The files of one tier: the data (src/data/cities-<tier>.data.ts) and the entry (src/cities/<tier>.ts).
// A list of rows as the columns src/city-rows.ts reads (CityColumns, rowsOf): the text of an object literal.
const columnsText = (rows: readonly CityRow[], readings: ReadonlyMap<number | string, string> = new Map(), facts: ReadonlyMap<number | string, CityFact> = new Map()): string => {
  const table = (values: readonly (string | null)[]): [string[], number[]] => {
    const list = [...new Set(values.filter((value): value is string => value !== null))];
    const at = new Map(list.map((value, index) => [value, index]));

    return [list, values.map((value) => (value === null ? -1 : at.get(value)!))];
  };
  const joined = (values: readonly (string | null)[], separator: string): string => {
    for (const value of values) if (value?.includes(separator)) throw new Error(`A city's field holds "${separator}": ${value}`);

    return values.map((value) => value ?? "").join(separator);
  };
  const [subdivisions, subdivision] = table(rows.map((row) => (row[6] === null ? null : row[6].slice(row[5].length + 1))));
  const [languages, language] = table(rows.map((row) => row[10]));
  const extra = rows.flatMap((row, at) => (row.length > 14 ? [[at, ...row.slice(14)]] : []));
  // The time zones the list uses, and for each city the place of its zone in them times two, plus one where the zone is an estimate (-1 for none).
  const [zones, zoneAt] = table(rows.map((row) => facts.get(row[0])?.zone ?? null));
  const zone = rows.map((row, at) => (zoneAt[at]! < 0 ? -1 : zoneAt[at]! * 2 + (facts.get(row[0])!.guessed ? 1 : 0)));
  const fields: [string, unknown][] = [
    ["id", joined(rows.map((row) => (typeof row[0] === "number" ? row[0].toString(36) : `~${Number(row[0].slice(3)).toString(36)}`)), ",")],
    ["lat", rows.map((row) => Math.round(row[1] * 1e4))],
    ["lon", rows.map((row) => Math.round(row[2] * 1e4))],
    ["population", rows.map((row) => row[3] ?? -1)],
    ["date", joined(rows.map((row) => (row[4] === null ? null : String(row[4]))), ",")],
    ["country", rows.map((row) => row[5]).join("")],
    ["subdivisions", joined(subdivisions, ",")],
    ["subdivision", subdivision],
    ["en", joined(rows.map((row) => row[7]), "|")],
    ["ja", joined(rows.map((row) => row[8]), "|")],
    ["native", joined(rows.map((row) => row[9]), "|")],
    ["languages", joined(languages, ",")],
    ["language", language],
    ["capital", rows.map((row) => row[11]).join("")],
    ["capitalOf", joined(rows.map((row) => row[12]), "|")],
    ["sources", rows.map((row) => row[13].toString(16).padStart(2, "0")).join("")],
    // A reading only where it is not the one src/city-rows.ts works out from the Japanese name (readingOfName).
    ["reading", joined(rows.map((row) => { const reading = readings.get(row[0]) ?? null; return reading !== null && row[8] !== null && readingOfName(row[8]) === reading ? null : reading; }), "|")],
    ["zones", joined(zones, ",")],
    ["zone", zone],
    // Metres above sea level, whole, empty where none.
    ["elevation", joined(rows.map((row) => { const metres = facts.get(row[0])?.elevation ?? null; return metres === null ? null : String(metres); }), ",")],
    ["extra", extra],
  ];

  return `{\n${fields.map(([name, value]) => `  ${name}: ${JSON.stringify(value)},`).join("\n")}\n}`;
};

const cityFiles = (tier: TierName, rows: CityRow[], read: string, neRelease: string, readings: ReadonlyMap<number | string, string> = new Map(), facts: ReadonlyMap<number | string, CityFact> = new Map()): { data: string; entry: string } => {
  const { fn, constant, what } = TIER_FILES[tier];
  const first = rows[0]!;
  const data = `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.
// The ${rows.length.toLocaleString("en-US")} cities of the tier ${tier}: ${what}. src/city-rows.ts says what the columns are.
// Source: Wikidata (CC0), the snapshot data-sources/wikidata-cities-${read}.json
// Source: Natural Earth ${neRelease} 10m Populated Places (public domain), data-sources/natural-earth-populated-places-${neRelease}.json: what Wikidata lacks, and the capital class
// Source: Japan Post's postal-code data (no copyright claimed), data-sources/japan-post-municipalities-<day>.json (sources.json records which): the readings of Japan's municipalities Wikidata does not read

import type { CityColumns } from "../city-rows";

const ${constant}: CityColumns = ${columnsText(rows, readings, facts)};

export { ${constant} };
`;
  const name = first[7];
  const entry = `// The entry @johnmorrisdotca/kuni/cities/${tier}: ${what}. Written by scripts/build-data.ts. The core,
// @johnmorrisdotca/kuni/cities, joins this tier with the others and answers the lookups.

import { expandColumns } from "../city-rows";
import type { City } from "../city-rows";
import { ${constant} } from "../data/cities-${tier}.data";

let table: readonly City[] | null = null;

/**
 * The cities of the tier \`${tier}\`: ${what}. ${rows.length.toLocaleString("en-US")} of them, the most populous first, each a frozen object; the list is made on the first call and shared.
 *
 * @returns The list. Join it with other tiers through \`citySet\` in @johnmorrisdotca/kuni/cities.
 * @example
 * \`\`\`ts
 * import { ${fn} } from "@johnmorrisdotca/kuni/cities/${tier}";
 *
 * console.log(${fn}().length > 0);          // true
 * console.log(${fn}()[0].name.en);          // ${JSON.stringify(name)}
 * console.log(${fn}()[0].id);               // ${JSON.stringify(`Q${first[0]}`)}
 * console.log(${fn}()[0].country);          // ${JSON.stringify(first[5])}
 * \`\`\`
 */
const ${fn} = (): readonly City[] => {
  if (table === null) table = expandColumns(${constant});

  return table;
};

/**
 * The day the Wikidata snapshot of the cities was read: every name and figure in the cities is as Wikidata gave it on this day (Natural Earth's, ${neRelease}, are as that release has them).
 *
 * @example
 * \`\`\`ts
 * import { CITIES_READ } from "@johnmorrisdotca/kuni/cities/${tier}";
 *
 * console.log(CITIES_READ);  // ${JSON.stringify(read)}
 * \`\`\`
 */
const CITIES_READ = ${JSON.stringify(read)};

export { CITIES_READ, ${fn} };
export type { City };
`;

  return { data, entry };
};

// One country's cities, every tier together, the most populous first: src/data/cities-by-country/<code>.data.ts and the
// entry src/cities/<code>.ts, which the picker (and anything that wants one country) loads on its own.
const countryCityFiles = (alpha2: string, rows: CityRow[], englishName: string, readings: ReadonlyMap<number | string, string> = new Map(), facts: ReadonlyMap<number | string, CityFact> = new Map()): { data: string; entry: string } => {
  const code = alpha2.toLowerCase();
  const data = `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.
// The ${rows.length.toLocaleString("en-US")} cities of ${englishName} (${alpha2}), every tier together, the most populous first. src/city-rows.ts says what the columns are.
// Source: Wikidata (CC0), Natural Earth (public domain) and Japan Post (no copyright claimed), as src/data/cities-capitals.data.ts says

import type { CityColumns } from "../../city-rows";

const ${alpha2}: CityColumns = ${columnsText(rows, readings, facts)};

export { ${alpha2} };
`;
  const entry = `// Generated by scripts/build-data.ts. Do not edit by hand.
// The entry @johnmorrisdotca/kuni/cities/${code}: the ${rows.length.toLocaleString("en-US")} cities of ${englishName}, every tier together, as a list.

import { ${alpha2} } from "../data/cities-by-country/${code}.data";
import { expandColumns } from "../city-rows";
import type { City } from "../city-rows";

/**
 * The cities of ${englishName} in every tier (the capitals and the cities of 15,000 people or more): ${rows.length.toLocaleString("en-US")}, the most populous first. Also the default export.
 *
 * @example
 * \`\`\`ts
 * import cities from "@johnmorrisdotca/kuni/cities/${code}";
 *
 * console.log(cities.length);      // ${rows.length}
 * console.log(cities[0].name.en);  // ${JSON.stringify(rows[0]![7])}
 * console.log(cities[0].country);  // ${JSON.stringify(alpha2)}
 * \`\`\`
 */
const CITIES: readonly City[] = expandColumns(${alpha2});

export default CITIES;
export { CITIES };
`;

  return { data, entry };
};

// The parts of a tier, one for each first letter of a word of a name (src/city-start.ts): a city is in the part of each
// word of its English, Japanese and native names, so a search from the start of a word fetches one part.
const SPLIT_TIERS = ["capitals", "100k"] as const;
const startParts = (tier: (typeof SPLIT_TIERS)[number], rows: readonly CityRow[], readings: ReadonlyMap<number | string, string> = new Map(), facts: ReadonlyMap<number | string, CityFact> = new Map()): { key: string; entry: string }[] => {
  const parts = new Map<string, CityRow[]>(START_KEYS.map((key) => [key, []]));
  // The reading too, so a search in kana finds a name in kanji (とう, 東京).
  for (const row of rows) for (const key of startKeys([row[7], row[8], row[9], readings.get(row[0]) ?? null].flatMap((name) => (name === null ? [] : [fold(name)])))) parts.get(key)!.push(row);

  return [...parts].map(([key, list]) => ({
    key,
    entry: `// Generated by scripts/build-data.ts. Do not edit by hand.
// The entry @johnmorrisdotca/kuni/cities/${tier}-${key}: the ${list.length.toLocaleString("en-US")} cities of the tier ${tier} with a word of a name starting in the part ${key} (src/city-start.ts), the most populous first.

import { expandColumns } from "../city-rows";
import type { City, CityColumns } from "../city-rows";

const COLUMNS: CityColumns = ${columnsText(list, readings, facts)};

/** The cities of the tier ${tier} with a word of their English, Japanese or native name starting in the part ${key}. Also the default export. */
const CITIES: readonly City[] = expandColumns(COLUMNS);

export default CITIES;
export { CITIES };
`,
  }));
};

// A country's light list for a picker: each city's id and names, and whether it is one of the country's major cities
// (its national capital, or one of its first twenty, which head an urban area before any city inside another's).
const MAJOR_CITIES = 20;
const countryNames = (alpha2: string, rows: readonly CityRow[], englishName: string, readings: ReadonlyMap<number | string, string> = new Map()): string => {
  const flags = rows.map((row, at) => row[11] * 2 + Number(at < MAJOR_CITIES || row[11] === 1)).join("");
  const columns = columnsText(rows, readings);
  const keep = /^ {2}(id|en|ja|native|reading): .*$/gm;
  const code = alpha2.toLowerCase();

  return `// Generated by scripts/build-data.ts. Do not edit by hand.
// The entry @johnmorrisdotca/kuni/cities/names-${code}: the ${rows.length.toLocaleString("en-US")} cities of ${englishName}, their ids, names and tags, the most populous first.

import { namesOf } from "../city-rows";
import type { CityName } from "../city-rows";

/** The cities of ${englishName}, ids, names and tags, in the order of /cities/${code}; \`major\` for its capital and its first ${MAJOR_CITIES}. Also the default export. */
const CITY_NAMES: readonly CityName[] = namesOf({
${(columns.match(keep) ?? []).join("\n")}
  flags: ${JSON.stringify(flags)},
});

export default CITY_NAMES;
export { CITY_NAMES };
`;
};

// The loaders of the parts and of the light lists, for /places.
const startLoaders = (codes: string[]): string => `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.
// One dynamic import for each part of the tiers split by first letters, and for each country's light list.

import type { City, CityName } from "../city-rows";

type Loader = () => Promise<{ CITIES: readonly City[] }>;

const CITY_START_LOADERS: Readonly<Record<"capitals" | "100k", Readonly<Record<string, Loader>>>> = {
${SPLIT_TIERS.map((tier) => `  ${JSON.stringify(tier)}: {\n${START_KEYS.map((key) => `    ${JSON.stringify(key)}: () => import("../cities/${tier}-${key}.js"),`).join("\n")}\n  },`).join("\n")}
};

const CITY_NAME_LOADERS: Readonly<Record<string, () => Promise<{ CITY_NAMES: readonly CityName[] }>>> = {
${codes.map((code) => `  ${code}: () => import("../cities/names-${code}.js"),`).join("\n")}
};

export { CITY_NAME_LOADERS, CITY_START_LOADERS };
`;

// The loaders: one dynamic import for each country that has cities, so a bundler makes a chunk of each.
const cityLoaders = (codes: string[]): string => `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.
// One dynamic import for each of the ${codes.length} countries with cities, so a bundler makes a chunk of each.

import type { City } from "../city-rows";

type Loader = () => Promise<{ CITIES: readonly City[] }>;

const CITY_LOADERS: Readonly<Record<string, Loader>> = {
${codes.map((code) => `  ${code}: () => import("../cities/${code}.js"),`).join("\n")}
};

export { CITY_LOADERS };
`;

// src/data/city-index.data.ts: the country of each city that no tier file holds (no capital, under 100,000 people), so that
// cityById fetches that one country's file instead of every one. Each country's Wikidata numbers, sorted, written as the
// gap from the one before in base 36 with commas between; an "ne:<number>" id is written "~" and its number in base 36.
const cityIndex = (rows: readonly CityRow[]): string => {
  const byCountry = new Map<string, { items: number[]; ne: number[] }>();
  for (const row of rows) {
    if (row[11] !== 0 || (row[3] ?? 0) >= 100000) continue;
    const entry = byCountry.get(row[5]) ?? { items: [], ne: [] };
    if (typeof row[0] === "number") entry.items.push(row[0]);
    else entry.ne.push(Number(String(row[0]).slice(3)));
    byCountry.set(row[5], entry);
  }
  const lines = [...byCountry.keys()].sort().map((code) => {
    const { items, ne } = byCountry.get(code)!;
    const sorted = [...items].sort((a, b) => a - b);
    const gaps = sorted.map((value, at) => (value - (at === 0 ? 0 : sorted[at - 1]!)).toString(36));

    return `  ${code.toLowerCase()}: ${JSON.stringify([...gaps, ...ne.sort((a, b) => a - b).map((value) => `~${value.toString(36)}`)].join(","))},`;
  });

  return `// Generated by scripts/build-data.ts. Do not edit by hand: change the script or its inputs and run pnpm data.
// The country of each city no tier file holds, for cityById: per country, its Wikidata numbers sorted and written as the
// gap from the one before in base 36, commas between; "~" and a number in base 36 for an id "ne:<number>".

const CITY_INDEX: Readonly<Record<string, string>> = {
${lines.join("\n")}
};

export { CITY_INDEX };
`;
};

// docs/cities.md: what the tiers hold, where each fact came from, and what is missing.
const citiesDoc = (report: Report, snapshot: CitiesSnapshot, naturalEarth: NaturalEarthFile, placeFacts: CityFactsReport): string[] => {
  const percent = (part: number, whole: number): string => (whole === 0 ? "0%" : `${((part / whole) * 100).toFixed(1)}%`);
  const n = (value: number): string => value.toLocaleString("en-US");
  const names = Object.keys(report.tiers) as TierName[];
  const lines = [
    "# The cities: what is known",
    "",
    "Written by `scripts/build-data.ts` from `scripts/cities.ts`; do not edit it by hand. Every figure here is counted",
    `from the two inputs: the Wikidata snapshot of ${report.read} (CC0) and Natural Earth ${report.neRelease}'s 10m Populated Places (public domain).`,
    "",
    "## The tiers",
    "",
    "`capitals` holds every capital of any size; `1m`, `100k` and `15k` hold every city of that many people, capitals included, so a city can be in `capitals` and in one of the others. `citySet` keeps a city once.",
    "",
    "| Tier | Entry | Holds | Cities | With a Japanese name | Japanese name from Natural Earth | Population from Natural Earth |",
    "|---|---|---|---:|---:|---:|---:|",
    ...names.map((name) => {
      const stats = report.tiers[name];

      return `| \`${name}\` | ${TIER_FILES[name].file ? `\`@johnmorrisdotca/kuni/cities/${name}\`` : "`loadCities(\"15k\")`"} | ${TIER_FILES[name].what} | ${n(stats.cities)} | ${n(stats.ja)} (${percent(stats.ja, stats.cities)}) | ${n(stats.jaFromNaturalEarth)} | ${n(stats.populationFromNaturalEarth)} |`;
    }),
    `| every city once | | | ${n(report.total)} | ${n(report.total - report.withoutJa)} (${percent(report.total - report.withoutJa, report.total)}) | ${n(report.jaFromNaturalEarth)} | ${n(report.populationFromNaturalEarth)} |`,
    "",
    "## How a city is chosen",
    "",
    `- **Wikidata**: the items that are an instance of a human settlement (Q486972 and every class below it through P279), have coordinates (P625) and a best-ranked population (P1082) of ${n(snapshot.floor)} or more: ${n(snapshot.counts.candidates ?? 0)} items with that population and coordinates, of which ${n(snapshot.counts.settlements ?? 0)} are a city, town or other settlement (${n(snapshot.counts.areas ?? 0)} more are only a metropolitan area, urban area or conurbation, and are left out; the rest are districts, counties and the like); every item that is the current capital (P36) of a country or a subdivision; and every item Natural Earth's places name. The queries are written in the snapshot file itself.`,
    `- **Natural Earth**: ${n(report.naturalEarthPlaces)} places ("Historic place" left out). ${n(report.naturalEarthJoined)} name a Wikidata item (WIKIDATAID) that the snapshot holds; ${n(report.naturalEarthToArea)} name an item that is an area or a unit (Jamalpur naming Jamalpur District) and are matched again as if they named none; ${n(report.naturalEarthMatchedByPlace)} more were matched by position (within 15 km, same country, same name); the ${n(report.naturalEarthOnly + report.naturalEarthLeftOut.noCountry + report.naturalEarthLeftOut.belowFloor)} left have no Wikidata item here: ${n(report.naturalEarthOnly)} are cities of their own, with an id \`ne:<Natural Earth's number>\` (a capital, or 15,000 people or more); the others have no country, or are small and no capital, and are left out.`,
    "- **Which source wins**: Wikidata's label, point and population are kept where it has them. Natural Earth fills a Japanese name, a population or a point Wikidata does not have, and a capital where Wikidata names none; each city says which in its `source` field.",
    `- **Population**: the best-ranked statement of the latest day (P585); of statements with no day, the largest. Natural Earth's \`POP_MAX\` has no day. A figure that is not a count of the city's own is not used, and the next is (\`scripts/fetch-city-populations.ts\` reads, for each figure, its rank, its day, how it was found, P459, and the sites its references name, P854): a figure whose every reference is a web site's own estimate, World Population Review's or Demographia's (${n(report.figures.estimateSite.length)}: Lobamba's 114,585); a figure above its country's people, or within 95% to 110% of a first-level subdivision's where the city is neither that subdivision (Prague) nor its capital, which is that subdivision's (${n(report.figures.areaFigure.length)}; Gros Islet's 21,660, the Gros Islet Quarter's, is left out by id, the quarter having the town's name). A figure above the people of a subdivision the city lies in, of any level, is a larger area's too: it is left out when the subdivision's figure is no older than the city's own, and a city that is the subdivision's capital, its item or of its name may be 15% above it, no more (${n(report.figures.subdivisionFigure.length)}; Beirut's 2,421,354 against Beirut Governorate's 433,249). Natural Earth's \`POP_MAX\`, which Natural Earth gives no day and which a city takes where Wikidata has no figure left, is held to the same rule against a subdivision's figure of any age (${n(report.figures.naturalEarthFigure.length)}; Damascus's 2,466,000, and the city has none), and \`NOT_INSIDE\` applies to it too. Where Wikidata prefers an estimate of IBGE, Brazil's statistics office, to its newer census, the census wins (${n(report.figures.ibgeCensus.length)}; Guarulhos's 1,291,771 of 2022, not the estimate of 1,324,781 of 2015): a statement of method census whose every reference is IBGE's, newer than the estimate, alone on its day, and within 80% to 125% of the estimate, else the build stops. Two cities of one country, 25 km or more apart, with the identical census figure of 100,000 people or more have one copied from the other: it is refused for the cities that do not keep it and they take their next figure: the city whose own statement before it is within 1.5 times of it keeps it, and if none or several are, all are refused (${n(report.sameCensus.length)}; Buldon's and Cotabato City's 383,383, kept by Cotabato City, named in the build log), and Cubatão's and Itanhaém's 112,476, which IBGE's own pages give for both, is kept for both (\`SAME_CENSUS_CONFIRMED\`; the build stops where such an entry no longer matches). Where the code is not a subdivision that holds the city (Nouakchott's three regions are its parts, Hafar Al-Batin's Northern Borders is 380 km away), \`NOT_INSIDE\` names it and the figure is kept. Wikidata's own word for how a figure was found (P459) does not choose: World Population Review's figures are often called a census. Where Wikidata has no figure for the city itself, the census's is set by hand, with its source and day (${n(report.figures.setByHand.length)}, \`scripts/city-populations.ts\`: Kumasi's 443,981 of 2021, not World Population Review's 3,903,480 for the urban area), and the city's \`source.population\` says \`kuni\`.`,
    "- **Subdivision**: the ISO 3166-2 code, from Wikidata's P300 on the city or the places it is in (P131), restricted to the first-level subdivisions kuni lists for its country; where there are several, the first in code order.",
    `- **Areas**: Wikidata's human settlements include areas of several cities and the units that hold them. An item that is only a metropolitan area, an urban area, a conurbation, an urban agglomeration or a built-up area (by its class) is left out when the snapshot is made, and so is one whose English name ends in Province, County, Prefecture, Governorate, District, Regency, Oblast or Department, or names an area (metropolitan area, urban area, agglomeration, conurbation), or starts 'County of', 'Province of', 'District of', 'Municipality of', 'City of' or 'Greater' (Greater Sudbury, Greater Napanee and Greater Noida are cities and stay), or ends in a number (Prague 5, Sector 3, Municipio 2: a numbered district), or starts 'Metropolitan', 'Metro', 'Metropolis of', 'Commune' or 'Sectorul' (Metropolitan Toronto, Metro Manila, the Metropolis of Lyon, Burundi's communes, Chișinău's sectors), or names a regional municipality or a 'State of' (North East State of Somalia), or ends in 'Region' or 'Region of …' (Øresund Region, Kurdistan Region of Iraq; a name with a comma, a town told apart by its region, stays), 'Capital City' (Podgorica Capital City, the unit round the city), 'Urban Corridor' or 'New Area' (Binhai New Area), or ends in a unit below a district (Upazila, Thana, Tehsil, Taluka, Municipal Okrug, Subdistrict, Ward, Union, Arrondissement, County Borough, Regional Council or Commune: Gazipur Sadar Upazila; the word alone, Union in New Jersey, is a town's name and stays), unless it is a capital or Natural Earth names it. A few items are left out by name, each with its reason (NOT_CITIES in scripts/cities-config.ts: Moro, Papua New Guinea, at 6.3 million people; Dagbon, a traditional kingdom of Ghana, at 4 million). Land is no town (${n(report.figures.land.length)}): an atoll, a reef island or an archipelago that is no capital (Tarawa, Kiribati: the town is South Tarawa), and an island where a capital or a town of its name stands within ${LAND_KM} km (Saint Thomas, the island of Charlotte Amalie); its id answers with that town. In Iowa, Illinois, Indiana, Kansas, Missouri, Nebraska and the Dakotas a township is a civil unit of its county with cities inside it: every township is left out (${n(report.leftOut.township)}; Kaw Township, round Kansas City), each id answering with the city of its own name, else the nearest within 15 km of a quarter of its people or more; elsewhere a township is the municipality people live in (Toms River, New Jersey; Clinton Township, Michigan) and stays. Some cities with such a name are lost; a city that Natural Earth names is kept. Then a unit or a part of a city that Wikidata names as a settlement is left out: a name ending in County, District, Subdistrict, Microdistrict, Raion, Governorate, Territory, Region or Area (a capital, a name with a comma, and a name in brackets stay), a numbered or named part ("Zone 7 of Milan", "third sector of Marseille"), and a municipality with a town of its own name within 25 km (Kodad municipality); its id answers with that town, else the city it is part of, else a city within 3 km, else the biggest within 15 km of twice its people (Xətai raion, Baku), else none (${n(Object.values(report.townshipCities).length)} ids in all with the townships). Where Natural Earth names such a unit and no city stands apart, it is the town Natural Earth has (${n(report.unitTowns)}: Yishui County is Yishui), with the town's point and people, not the county's.`,
    `- **Capitals**: a country has exactly one national capital (Natural Earth's "Admin-0 capital" among the items that are a capital of it, else the most populous Wikidata names): ${n(report.capitals.national)} cities are one. Another seat of government (Cape Town, Kyoto) is an \`alternate\` (${n(report.capitals.alternate)}); the capital of a subdivision needs an ISO 3166-2 code kuni lists (${n(report.capitals.subdivision)}), and Natural Earth's subdivision capitals with none (${n(report.capitals.droppedWithoutCode)}) are not capitals here. Every capital says what it is the capital of in \`capitalOf\`.`,
    "- **One city once**: two items with one name in one country within 15 km, one of them of 100,000 people or more, are one city; the one with a capital behind it, else Natural Earth's, else the more populous, is kept.",
    `- **Urban area** (\`metro\`, ${n(report.withMetro)} cities): the urban area a city heads, one source for each country. Canada: Statistics Canada's census metropolitan areas and census agglomerations, the estimate of 1 July 2025 (Table 17-10-0148-01), else the 2021 Census (Table 98-10-0005-01). The United States: the Census Bureau's metropolitan and micropolitan statistical areas on 1 July 2024. The other members of the OECD: its functional urban areas, the latest year it gives. China and India, whose own figure for a city is its whole municipality: their censuses' urban figures for their first cities, typed as facts with their source and date (\`scripts/urban-facts.ts\`: the urban resident population of China's twenty-one megacities in 2020; India's twenty largest urban agglomerations in 2011, on which Mumbai ranks ahead of Delhi, the larger today); their other cities rank after these, by Wikidata's metro where bigger, else their own figure. An area belongs to the city its name names first ("Ottawa - Gatineau" to Ottawa, "Dallas-Fort Worth-Arlington" to Dallas), in its province or state, the most populous where two share the name; an area whose name is no city's is set by id in \`scripts/metro-links.ts\`, with the reason. ${n(report.areasUnmatched.length)} areas name no city kuni has (most are small Canadian agglomerations named for a region). The area's figure ranks a city even where it is below the city's own (Ulsan). Where a city heads none, Wikidata's metropolitan area where it is bigger than the city, an estimate (\`metro.estimated\`, \`rankEstimated\`), unless a bigger official area lies within 60 km, which holds it (Kyoto and Kobe, in Osaka's): then, and where there is none, the city's own figure (an estimate too in a country with no official areas). South Africa's metropolitan municipalities are set on their seats by name in \`scripts/metro-links.ts\` (eThekwini on Durban). Hong Kong, Macau and Taiwan are under their own codes, whatever Wikidata's country.`,
    `- **A territory's own code**: a town in a territory with an ISO 3166-1 code of its own is under that code, not its parent's, though Wikidata's country (P17) is the parent's: its ISO 3166-2 code is the territory's (US-GU is Guam, FR-974 Réunion, NO-21 Svalbard, FI-01 Åland: \`SEPARATE_CODES\` in \`scripts/cities-config.ts\`), so Dededo is Guam's and Bayamón Puerto Rico's (${n(Object.values(report.ownCountry).reduce((sum, one) => sum + one, 0))} cities: ${Object.entries(report.ownCountry).sort(([a], [b]) => a.localeCompare(b, "en")).map(([pair, count]) => `${pair.replace(" ", " to ")} ${count}`).join(", ")}). Western Sahara (EH) has no subdivisions: a town Wikidata places in Morocco's regions of Laâyoune-Sakia El Hamra or Dakhla-Oued Ed-Dahab south of 27°40′ N, the territory's northern border, is in EH (Laayoune). Wikidata gives some towns only a class that is no kind of settlement (a commune of France, as Les Abymes is; a municipality of the Netherlands; a local council of Malta; a commune of French Polynesia; a district of the Turks and Caicos Islands): \`scripts/fetch-cities-extra.ts\` asks for them by class.`,
    `- **Inside another city's area** (\`inMetroOf\`, ${n(report.inMetroOf)} cities): a city that heads no area but lies inside another city's, ranked after every city that heads one. Set by id in \`scripts/metro-links.ts\` with the reason (Ecatepec in Mexico City's, Thane in Mumbai's, Giza in Cairo's, New York City's boroughs, every district of Bangkok); named in the Census Bureau's area (Fort Worth in Dallas-Fort Worth-Arlington); in Canada, a municipality of Statistics Canada's list of the municipalities of each area (Table 98-10-0003-01: Mississauga and Brampton are in Toronto's); else a city within 10 km plus 5 km for each square root of a million people of the nearest city whose area holds three times its own people or more, or in a country with no areas whose own figure of a million or more does. A city of a million people or more is never put inside another's for being near it (Yokohama, Kobe and Kyoto rank by their own). In China and India a city below the census list is ranked after it (\`urbanAreaUnknown\`, ${n(report.withoutUrbanFigure)} cities).`,
    "- **Names**: English is Wikidata's label, else Natural Earth's; a city with neither is left out. Japanese is Wikidata's label (always preferred: it is curated by people), else Natural Earth's (not where it is written in hiragana for a place outside Japan, which marks a machine's guess), else `null`: never an English name copied in, and never made up; the few written for this package (`JA_NAMES` in `scripts/cities-config.ts`, each with its reason: East Jerusalem is 東エルサレム, not the whole city's エルサレム) say `kuni` as their source. The native name is the label in the country's official language (P37, language code P424; the first in code order that has a label, English left out), and Wikidata's native label (P1705, which often names a regional language: Kölle for Köln) only where there is none; it is `null` where it is the English name.",
    `- **Time zone** (\`timeZone\`, \`timeZoneEstimated\`): the IANA zone the city keeps, for a page that shows the time there, from IANA's tzdb 2026e \`zone.tab\` (public domain) and Wikidata's zones of the subdivisions (CC0), and from no other source (Natural Earth's TIMEZONE column is not used: NOTICE.md says why). In order: a country with one zone gives it (${n(placeFacts.zoneOfOneZoneCountry)} cities); else the zone Wikidata names for the city's first-level subdivision alone (${n(placeFacts.zoneOfSubdivision)}); else the zone of a city zone.tab lists for the country that this one is within ${NEAR_KM} km of, or is (${n(placeFacts.zoneAtZoneTabCity)}), and ${n(placeFacts.zoneNamed)} are set by id with the reason in \`scripts/city-facts.ts\` (Tabatinga, Gorno-Altaysk, El Paso). Those are not estimates. The other ${n(placeFacts.zoneEstimated)} cities have \`timeZoneEstimated\` true: ${n(placeFacts.zoneEstimatedBySubdivision)} take the zone kuni chose for their subdivision (\`/zones\`'s \`subdivisionTimeZone\`, where it chose among Wikidata's or the subdivision lies in more than one zone: ${n(placeFacts.zoneEstimatedInSplitSubdivision)} are in a subdivision known to be split, a state such as Texas or Indiana), and ${n(placeFacts.zoneEstimatedWithoutSubdivision)} the zone of the nearest zone.tab city, having no subdivision here (Indonesia's cities). Kuni has no boundaries, so a town near the edge of a zone can be given its neighbour's. ${n(placeFacts.zoneNone)} cities are in a country with no zone in zone.tab and have none.`,
    `- **Elevation** (\`elevation\`, ${n(placeFacts.elevation)} cities): Wikidata's best-ranked height above sea level (P2044, CC0), as Wikidata normalises it to metres, kept to the whole metre. A city with several values keeps the middle one only when they lie within ${ELEVATION_SPREAD} m of each other (${n(placeFacts.elevationManyValues)} cities had several; ${n(placeFacts.elevationDroppedSpread)} were further apart and have none), and a value outside ${ELEVATION_MIN} to ${ELEVATION_MAX} m is a mistake and is left out (${n(placeFacts.elevationDroppedRange)}). A value above sea level that is more than ${OUTLIER_METRES} m from the middle of the values of ${OUTLIER_MINIMUM} or more cities within ${OUTLIER_KM} km, where they agree within ${OUTLIER_AGREE} m (not counting the highest and the lowest of six or more), is a single bad value and is left out too (${n(placeFacts.elevationDroppedOutlier)}); a value below sea level is never left out (Jericho, Tiberias). ${n(placeFacts.elevationDroppedById)} values known to be wrong that this cannot catch (a town of Kentucky at 1,667 m) are left out by id, each with its reason in \`scripts/city-facts.ts\`. It is never made up, and a city Wikidata gives none has none.`,
    "",
    "## What was left out",
    "",
    `Of the ${n(report.wikidataItems)} items in the snapshot: ${n(report.leftOut.noName)} had no English name (in Wikidata or Natural Earth), ${n(report.leftOut.noPoint)} no coordinates, ${n(report.leftOut.noCountry)} no country, ${n(report.leftOut.noPopulation)} no population and were no capital, ${n(report.leftOut.area)} had an English name of an area or an administrative unit (a metropolitan area, an urban area, a province, a county, a district) and no capital or Natural Earth place behind them, ${n(report.leftOut.duplicate)} were the same city as another item (Tokyo is two), and ${n(report.leftOut.belowFloor)} fell below ${n(snapshot.floor)} people by the figure used (they were in because another statement was above it, or Natural Earth names them).`,
    "",
    "## What is missing",
    "",
    `- **Japanese name**: ${n(report.withoutJa)} of ${n(report.total)} cities have none, in either source; the field is \`null\`.`,
    `- **Native name**: ${n(report.withoutNative)} cities have none or it is the English name; the field is \`null\`.`,
    `- **Subdivision**: ${n(report.withoutSubdivision)} cities have none (Wikidata does not place them in a first-level subdivision kuni lists).`,
    `- **Elevation**: ${n(placeFacts.cities - placeFacts.elevation)} of ${n(report.total)} cities have none.`,
    "",
    `Natural Earth release ${naturalEarth.release}; Wikidata read ${snapshot.read}.`,
    "",
  ];

  return lines;
};

// The ids of cities never change: an id a past release had that this one does not must be in data-sources/city-id-aliases.json,
// either as the id of the city it was merged into or as null (removed, and answering nothing). Returns what is not.
const unresolvedIds = (released: readonly (number | string)[], current: ReadonlySet<string>, aliases: Record<string, string | null>): string[] => {
  const idOf = (id: number | string): string => (typeof id === "number" ? `Q${id}` : id);

  return released.map(idOf).filter((id) => !current.has(id) && !(id in aliases));
};

// src/data/city-aliases.data.ts: the old ids and the ids they answer with.
const cityAliases = (aliases: Record<string, string | null>, current: ReadonlySet<string>): string => {
  const pairs = Object.entries(aliases).filter(([, target]) => target !== null && current.has(target)).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }));

  // Written small, as the core of /cities carries it: "Q2415" is "1v3" (the number in base 36), anything else ("ne:12")
  // is written as it is after a "!"; pairs are old=new, with commas between (an "ne:" id has a colon of its own).
  const short = (id: string): string => (/^Q\d+$/.test(id) ? Number(id.slice(1)).toString(36) : `!${id}`);

  return `// Generated by scripts/build-data.ts. Do not edit by hand: the aliases are in data-sources/city-id-aliases.json.
// The ids that were a city's in an earlier release and now answer with another city (merged), so that an id a page stored keeps working.
// Written small: each pair is old=new, an item number in base 36 ("1v3" is Q2415) or "!" and the id as it is.

const PAIRS: string = ${JSON.stringify(pairs.map(([old, target]) => `${short(old)}=${short(target as string)}`).join(","))};
const long = (text: string): string => (text.startsWith("!") ? text.slice(1) : \`Q\${Number.parseInt(text, 36)}\`);

const CITY_ALIASES: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(PAIRS === "" ? [] : PAIRS.split(",").map((pair) => pair.split("=").map(long) as [string, string])),
);

export { CITY_ALIASES };
`;
};

export { TIER_FILES, columnsText, cityFiles, countryCityFiles, SPLIT_TIERS, startParts, countryNames, startLoaders, cityLoaders, cityIndex, citiesDoc, unresolvedIds, cityAliases };
