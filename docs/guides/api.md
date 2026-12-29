---
title: API
section: explanation
order: 33
description: The runtime exports of every entry point and the shapes of the records.
---

## API

The [documentation](https://johnmorrisdotca.github.io/kuni/docs/) provides paired guides, local search and checked examples. The [complete country-resource catalogue](./country-resources.md) names every existing per-country import, including subdivisions and their facts.

The [API reference](https://johnmorrisdotca.github.io/kuni/api.html) lists every export of every entry point with its signature and its comment. `pnpm docs:site` retains the index anchors and builds individual reference pages from source, so the documentation stays with the code.

| Entry | Exports |
| --- | --- |
| `@johnmorrisdotca/kuni` | `country`, `countries`, `countryByName`, `countryName`, `dependenciesOf`, `flag`, `continentName`, `continentReading`, `subregionName`, `fold`, `foldKana`, `isCountryCode`, `COUNTRY_CODES`, `COUNTRY_STATUSES`, `CONTINENTS`, `LANGUAGES`, `VERSION`, and the types `Country`, `CountryCode`, `CountryStatus`, `Continent`, `Language`, `CountriesOptions`, `CountryOrder`, `CountryNameOptions`, `Subdivision` and `SubdivisionType` |
| `@johnmorrisdotca/kuni/codes` | `COUNTRY_CODES`, `isCountryCode` and the type `CountryCode` |
| `@johnmorrisdotca/kuni/subdivisions` | `subdivisions`, `allSubdivisions`, `subdivision`, `subdivisionByShortCode`, `subdivisionByName`, `subdivisionsByName`, `subdivisionByFormerCode`, `subdivisionsByFormerCode`, `subdivisionTypeLabel`, `SUBDIVISION_TYPES`, and the types `Subdivision`, `SubdivisionType`, `Level`, `SubdivisionsOptions` and `SubdivisionByNameOptions` |
| `@johnmorrisdotca/kuni/subdivision-reforms` | `subdivisionReforms`, and the types `SubdivisionReform` and `SubdivisionReformUnit` |
| `@johnmorrisdotca/kuni/subdivisions/<code>` | the country's list as the default export and as `SUBDIVISIONS` |
| `@johnmorrisdotca/kuni/load` | `loadSubdivisions` and the type `Subdivision` |
| `@johnmorrisdotca/kuni/facts` | `facts`, `allFacts`, `distanceKm`, `FACTS_READ`, and the types `CountryFacts`, `LatLon`, `DrivingSide`, `WeekStart`, `MeasurementSystem`, `PaperSize` and `HourCycle` |
| `@johnmorrisdotca/kuni/trivia` | `trivia`, `allTrivia`, `TRIVIA_READ`, `CountryTrivia` |
| `@johnmorrisdotca/kuni/zones` | `subdivisionTimeZone`, `timeZoneAt`, and the type `ZoneAnswer` |
| `@johnmorrisdotca/kuni/subdivision-facts` | `loadSubdivisionFacts`, and the types `SubdivisionFacts` and `LatLon` |
| `@johnmorrisdotca/kuni/subdivision-facts/<code>` | the country's subdivision facts as the default export and as `SUBDIVISION_FACTS` |
| `@johnmorrisdotca/kuni/withdrawn` | `withdrawn`, `withdrawnCountries`, `WITHDRAWN_READ` and the type `WithdrawnCountry` |
| `@johnmorrisdotca/kuni/capitals` | `capitalsOf`, `CAPITALS_READ`, and the types `CountryCapital` and `CapitalRole` |
| `@johnmorrisdotca/kuni/reserved` | `reservedPlace`, `reservedPlaces`, `RESERVED_KINDS`, `RESERVED_READ`, and the types `ReservedPlace`, `ReservedKind` and `ReservedPlacesOptions` |
| `@johnmorrisdotca/kuni/cities` | `citySet`, `loadCities`, `citiesOf`, `cityById`, `CITY_TIERS`, and the types `City`, `CityAt`, `CitySet`, `CitySource`, `CityTier` and `NearestOptions` |
| `@johnmorrisdotca/kuni/names/fr`, `@johnmorrisdotca/kuni/names/es`, `@johnmorrisdotca/kuni/names/de`, `@johnmorrisdotca/kuni/names/zh-Hans`, `@johnmorrisdotca/kuni/names/zh-Hant`, `@johnmorrisdotca/kuni/names/ko`, `@johnmorrisdotca/kuni/names/pt`, `@johnmorrisdotca/kuni/names/ar`, `@johnmorrisdotca/kuni/names/ru` | each: `names` (also the default export), with `countryName`, `countryVariants`, `countryByName`, `countries` and `fold`, and the types `Names`, `NamedCountry`, `NamesLanguage`, `NamesListOptions` and `NamesNameOptions` |
| `@johnmorrisdotca/kuni/subdivision-names/es`, `@johnmorrisdotca/kuni/subdivision-names/de`, `@johnmorrisdotca/kuni/subdivision-names/zh-Hans`, `@johnmorrisdotca/kuni/subdivision-names/zh-Hant`, `@johnmorrisdotca/kuni/subdivision-names/fr`, `@johnmorrisdotca/kuni/subdivision-names/ko`, `@johnmorrisdotca/kuni/subdivision-names/pt`, `@johnmorrisdotca/kuni/subdivision-names/ar`, `@johnmorrisdotca/kuni/subdivision-names/ru` | each: `names` (also the default export), with `subdivisionName`, `subdivisionNameSource`, `subdivisionsByName`, `subdivisionByName`, `subdivisionsOf`, `count` and `fold`, and the types `SubdivisionNames`, `NamedSubdivision`, `NameSource`, `SubdivisionNamesLanguage` and `SubdivisionNamesSearchOptions` |
| `@johnmorrisdotca/kuni/places` | `continents`, `countriesOf`, `searchPlaces`, `placeFacets`, `placeTagsMatching`, `TAGS`, `cityNamesOf`, and the types `CityName`, `PlaceContinent`, `PlaceFacets`, `PlaceHit`, `PlaceKind`, `PlaceTag`, `PlaceTagId` and `SearchPlacesOptions` |
| `@johnmorrisdotca/kuni/cities/capitals` | `capitalCities`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/1m` | `cities1m`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/100k` | `cities100k`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/<code>` | the country's cities as the default export and as `CITIES` |
| `@johnmorrisdotca/kuni/groupings` | `groupings`, `grouping`, `groupingsOf`, `membersOf`, `unknownMembersOf`, `GROUPING_KINDS`, and the types `Grouping`, `GroupingKind`, `GroupingMember`, `GroupingName`, `GroupingOther`, `GroupingSource`, `GroupingStatus`, `GroupingsOptions` and `GroupingDateOptions` |
| `@johnmorrisdotca/kuni/element` | `KuniCard`, `defineCard`, `KUNI_CARD_FIELDS`, `KUNI_CARD_OPTION_KEYS`, `readCardColors`, and the type `KuniCardOptions` |
| `@johnmorrisdotca/kuni/picker` | `KuniPicker`, `definePicker`, `KUNI_PICKER_FIELDS`, and the types `KuniPickerValue` and `KuniPickerDetail` |
| `@johnmorrisdotca/kuni/picker/define` | registers `<kuni-picker>` and re-exports `/picker` |

A country:

```ts
import type { CountryStatus } from "@johnmorrisdotca/kuni";
import type { SubdivisionType } from "@johnmorrisdotca/kuni/subdivisions";

interface Country {
  alpha2: string;                 // "JP"
  alpha3: string;                 // "JPN"
  numeric: string;                // "392"
  kind: "iso" | "user";           // "user" for Kosovo, XK
  name: { en: string; ja: string; local?: string };   // local: its own name, "Deutschland"
  shortName?: { en?: string; ja?: string };           // "UK", アメリカ
  reading?: string;               // hiragana, where the Japanese name is in kanji: "にほん"
  flag: string;                   // the flag emoji
  continent: "AF" | "AN" | "AS" | "EU" | "NA" | "OC" | "SA";   // from UN M49; Antarctica by hand
  subregion?: string;             // UN M49: "030", Eastern Asia
  callingCode?: string;           // "+81"; "+1" for every member of the North American plan
  currency?: string[];            // ["JPY"]
  tld?: string;                   // "jp"; "uk" for GB
  capital?: { en: string; ja: string };   // "Tokyo", 東京
  zones?: string[];               // ["Asia/Tokyo"]
  languages?: string[];           // ["ja"]
  subdivisionType?: SubdivisionType;   // "prefecture"
  aliases?: string[];             // other names it goes by
  status: CountryStatus;
  sovereign?: string;
  type?: { en: string; ja: string | null };
}
```

A subdivision:

```ts
import type { SubdivisionType } from "@johnmorrisdotca/kuni/subdivisions";

interface Subdivision {
  code: string;                   // "JP-13", always the full ISO 3166-2 code
  country: string;                // "JP"
  shortCode: string;              // "13"
  type: SubdivisionType | null;   // "metropolis"; null where no source says
  level: 1 | 2 | 3;
  parent?: string;                // "FR-IDF" for FR-75C, below the first level
  name: { en: string; ja: string | null };
  reading?: string;               // Japan's prefectures: "とうきょうと"
}
```

The facts about a country:

```ts
interface CountryFacts {
  alpha2: string;                 // "JP"
  population: number | null;      // 123366734; null with no permanent population
  populationYear: number | null;  // 2025
  populationSource: "World Bank SP.POP.TOTL" | "Wikidata" | null;
  areaKm2: number | null;         // 377973.68
  areaYear: number | null;        // where Wikidata gives one
  areaOf: "whole" | "land" | null;
  point: { lat: number; lon: number } | null;         // Wikidata's point for the country, not a computed centroid
  capitalPoint: { lat: number; lon: number } | null;
  borders: readonly string[];     // land borders, alpha-2; [] for an island
  drivingSide: "left" | "right" | null;
  weekStart: "mon" | "sun" | "sat" | "fri";
  measurement: "metric" | "US" | "UK";
  paper: "A4" | "US-Letter";
  hourCycle: "h12" | "h23";
}
```

A grouping:

```ts
interface Grouping {
  id: string;                     // "eu", "m49-030", "continent-as", "middle-east", "jp-kanto"
  kind: "continent" | "m49" | "membership" | "informal" | "subdivision";
  name: { en: string; ja: string };
  shortName?: { en?: string; ja?: string };   // "EU"
  reading?: string;               // "おうしゅうれんごう"
  otherNames?: readonly { en: string; ja: string; reading?: string }[];   // Kansai (関西地方) for the Kinki region
  informal: boolean;
  country?: string;               // for regions inside a country: "JP"
  parent?: string;                // for UN M49: "m49-142"
  sets?: readonly string[];       // for regions inside a country: the divisions it is part of
  members: readonly string[];     // alpha-2 codes, or ISO 3166-2 inside a country
  periods?: readonly { code: string; since: string | null; until: string | null }[];   // bodies only
  others?: readonly { code: string; status: "candidate" | "associate" | "observer" | "suspended" }[];
  definition: string;
  note?: string;
  source: { name: string; url: string; licence: string };
  asOf: string;                   // "2026-10-09"
}
```

Every function is pure and every object it hands out is frozen. A code or a name that is not one gives `null` (or an empty list), never a near miss.
