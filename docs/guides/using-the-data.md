---
title: Using the data
section: how-to
order: 32
description: Examples for countries, subdivisions, facts, groupings, withdrawn countries, cities and search by kind of place.
---

## Using the data

### 1. The countries

```ts
import { countries, country, countryByName, dependenciesOf } from "@johnmorrisdotca/kuni";

country("jp");                      // alpha-2 in either case, "JPN" or "392" too
countryByName("cote d'ivoire");     // Côte d'Ivoire, CI
countries({ order: "ja" });         // in Japanese order, by reading where a name is in kanji
country("DE")?.ioc;                 // "GER", the Olympic committee's code (absent where Wikidata gives none)
countries({ status: "un-member" }).length;             // 193
dependenciesOf("DK").map((one) => one.alpha2);         // ["FO", "GL"]
country("BM")?.sovereign;                              // "GB"
country("EH")?.sovereign;                              // undefined
```

### 2. One country's subdivisions

```ts
import states from "@johnmorrisdotca/kuni/subdivisions/us";
// const { SUBDIVISIONS } = require("@johnmorrisdotca/kuni/subdivisions/us");

states.filter((one) => one.type === "state").length;   // 50; DC and the six outlying areas make 57
```

### 3. Loaded when they are wanted

```ts
import { loadSubdivisions } from "@johnmorrisdotca/kuni/load";

const form = { country: "JP" };                          // what a form holds
const regions = await loadSubdivisions(form.country);   // [] for a country with none, null for a code that is not one
```

### 4. Every subdivision, on a server

```ts
import { subdivision, subdivisionByName, subdivisions, subdivisionTypeLabel } from "@johnmorrisdotca/kuni/subdivisions";

subdivisionByName("オンタリオ州", { country: "CA" })?.code;   // "CA-ON"
subdivisions("FR")?.length;                                  // 26 regions and overseas parts
subdivisions("FR", { level: "all" })?.length;                // 124, with the departments
subdivisionTypeLabel("JP-13", "ja");                         // "都"
```

### 5. The facts about a country

```ts
import { allFacts, distanceKm, facts, FACTS_READ } from "@johnmorrisdotca/kuni/facts";

const japan = facts("JP")!;
japan.population;     // 123366734
japan.populationYear; // 2025, the same year for every country but the ones Wikidata fills in
japan.areaKm2;        // 377973.68
japan.capitalPoint;   // { lat: 35.69, lon: 139.69 }
japan.borders;        // [], an island
japan.drivingSide;    // "left"
japan.weekStart;      // "sun"
Math.round(distanceKm(japan.capitalPoint!, facts("GB")!.capitalPoint!)); // 9558
FACTS_READ;           // "2026-10-09", the day Wikidata was read
```

Every population is the World Bank's Population, total (SP.POP.TOTL, CC BY 4.0) for 2025, so countries compare (India is ahead of China). `populationSource` says which. Kosovo, the Palestinian Territories, Taiwan, Western Sahara and a country the series does not give keep Wikidata's figure and year. Every other figure is Wikidata's, as it stood on the day in `FACTS_READ`. Antarctica has `population: null`, and an island `borders: []`; `docs/facts.md` lists every gap.

A few countries have more than one capital city. `capital` stays one name; `capitalsOf` (the `/capitals` entry) gives each city and its role (`political` and `economic` as well as `official`, `administrative`, `legislative`, `judicial` and `seat`), as the country's own government or law says (the page and the line are in `docs/capitals.md`), and `null` for every country without an entry:

```ts
import { capitalsOf } from "@johnmorrisdotca/kuni/capitals";

capitalsOf("ZA")?.map((one) => `${one.name.en} ${one.role}`); // ["Pretoria administrative", "Cape Town legislative", "Bloemfontein judicial"]
capitalsOf("JP");                                            // null
```

### 6. The facts about subdivisions

```ts
import { loadSubdivisionFacts } from "@johnmorrisdotca/kuni/subdivision-facts";
import prefectures from "@johnmorrisdotca/kuni/subdivision-facts/jp";

prefectures[0].capital;     // { en: "Sapporo", ja: "札幌市", reading: "さっぽろし" }
prefectures[12].population; // 14264798, for 2022
(await loadSubdivisionFacts("US"))?.find((one) => one.code === "US-CA")?.capital?.en; // "Sacramento"
```

### 7. Groupings

```ts
import { grouping, groupings, groupingsOf, membersOf, unknownMembersOf } from "@johnmorrisdotca/kuni/groupings";

grouping("eu")?.name.ja;                                  // "欧州連合"
grouping("eu")?.others?.filter((one) => one.status === "candidate").length; // 9
membersOf("eu", { on: "2019-06-30" })?.includes("GB");     // true
membersOf("brics", { on: "2015-01-01" })?.includes("EG");  // false: Egypt joined in 2024
unknownMembersOf("brics", { on: "2015-01-01" });          // ["ID"]: no day is given for Indonesia; not counted as a member
membersOf("g7", { on: "1975-06-01" });                    // []: the page gives 1975 only, so the six are unknown that day
unknownMembersOf("g7", { on: "1975-06-01" });             // ["DE", "FR", "GB", "IT", "JP", "US"]
membersOf("g7", { on: "1975-12-31" })?.includes("DE");    // true: a year counts from its end
groupingsOf("NO", { kind: "membership" }).map((one) => one.id); // ["un", "schengen", "eea", "nato", "oecd", "nordic-council"]
membersOf("jp-kanto");                                    // ["JP-08", ..., "JP-14"]
groupings({ kind: "informal" }).map((one) => one.id);     // ["middle-east", "latin-america", ...]
```

Each grouping has `definition`, `source` (name, address and licence) and `asOf`; an informal one has `informal: true` and, where definitions disagree, a `note`. `docs/groupings.md` cross-checks the bodies' lists against Wikidata and says what each grouping follows.

### 8. Withdrawn countries

```ts
import { withdrawn, withdrawnCountries } from "@johnmorrisdotca/kuni/withdrawn";

withdrawn("SU")[0].name.en;          // "Soviet Union" (also by "SUHH", "SUN" or "810")
withdrawn("SU")[0].until;            // "1992"
withdrawn("YU")[0].successors;       // ["CS"]: ISO's new code, itself withdrawn (below)
withdrawn("CS").map((one) => one.code); // ["CSXX", "CSHH"]: Serbia and Montenegro, then Czechoslovakia
withdrawn("BY")[0].reusedBy;         // "BY": the Byelorussian SSR's code is Belarus's now
withdrawnCountries().length;         // 31
```

The 31 are the entries of ISO 3166-3, whose codes, years and successors are the published list's, transcribed once and pinned whole by a test; their names in English and Japanese are Wikidata's (property P773). A successor is exactly the new code ISO lists, and may itself be withdrawn: Yugoslavia's is `CS`, which `withdrawn("CS")` answers as Serbia and Montenegro first and Czechoslovakia after. [docs/withdrawn.md](../withdrawn.md) says how, and lists their Japanese names for review. They are a list of their own: `country("SU")` is still `null`, `isCountryCode("SU")` is still `false` and `countries()` never holds them. A lookup by a code answers every withdrawn country that held it, the last one first, and an empty list for anything else; a record whose alpha-2 code a current country holds now (`BY`, `AI`, `BQ`, `GE`, `SK`) says so in `reusedBy`.

### 9. Cities

```ts
import { citySet, citiesOf, cityById } from "@johnmorrisdotca/kuni/cities";
import { countriesOf, searchPlaces } from "@johnmorrisdotca/kuni/places";
import { capitalCities } from "@johnmorrisdotca/kuni/cities/capitals";
import { cities1m } from "@johnmorrisdotca/kuni/cities/1m";

const world = citySet(capitalCities(), cities1m());   // tiers joined; each is its own import
world.byId("Q90")?.name.ja;                           // "パリ"
world.inCountry("JP").length;                         // the Japanese capitals and cities of a million or more
world.nearest({ lat: 48.8566, lon: 2.3522 })?.city.name.en; // "Paris", for a "you are here" marker

const japan = await citiesOf("JP");          // one country's cities, every tier, fetched when asked for
const paris = await cityById("Q90");                  // one city by its id (tiers loaded until it is found)
countriesOf("OC");                                    // the countries of a continent, from the groupings
(await searchPlaces("パリ", { lang: "ja" }))[0].label; // "パリ": English, Japanese or native names, accents and kana folded
```

A capital can appear in `capitals` and in its population tier. `citySet` keeps each city once. `id` is the Wikidata item (`"Q90"`), or `"ne:<number>"` where only Natural Earth has the place. A merged ID still resolves to the city it became. `name.ja` and `name.native` are optional. `name.jaShort` is the short Japanese name a map labels a city by (東京 for 東京都, 大阪 for 大阪市), beside the full `name.ja`. `timeZone` is the IANA zone a page gives a date formatter to show the time there (`timeZoneEstimated` is true where it is the nearest zone.tab city's or the subdivision's choice, not named by a source); `elevation` is the height above sea level in whole metres, left out where Wikidata has none; a city's languages are its country's, `country(city.country).languages`. [Use the cities](./cities.md) has the rest.

### Search by kind of place

```ts
import { placeFacets, searchPlaces } from "@johnmorrisdotca/kuni/places";

(await searchPlaces("島国"))[0].tags;                                  // ["country", "island", "island-country"]
(await searchPlaces("", { country: "JP", tag: "prefecture" })).length; // 20, the default limit
(await placeFacets("", { country: "JP", tag: "prefecture" })).total;   // 47
```

Every country, subdivision, city, grouping, withdrawn and reserved place has `tags`: its kind and the broader kinds. `TAGS` is the vocabulary, with names and search words in English, Japanese, French, Spanish, German, Simplified and Traditional Chinese, Korean, Portuguese, Arabic and Russian. `searchPlaces` finds a whole tag phrase in any of them, after exact names and codes. `tag` keeps records with any of the tags given, `kinds` chooses the record types, `placeFacets` counts matches per tag and `placeTagsMatching` says which tags a phrase names.
