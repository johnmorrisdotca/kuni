---
title: API
section: explanation
order: 33
description: すべてのエントリーポイントの公開しているものと、データの形です。
---

## API

[ドキュメント](https://johnmorrisdotca.github.io/kuni/docs/)には、英語と日本語のガイド、ページ内の検索、確認済みの例があります。[国ごとのデータの一覧（全部）](./country-resources.md)には、行政区画とそのデータを含め、国ごとのすべての import 先があります。

[API リファレンス](https://johnmorrisdotca.github.io/kuni/api.html)には、すべてのエントリーポイントが公開しているものが、型と説明コメント付きで並んでいます。`pnpm docs:site` は索引のアンカーを保ち、ソースから個別のリファレンスページを作るので、説明はコードと一緒に保たれます。

| エントリー | 公開しているもの |
| --- | --- |
| `@johnmorrisdotca/kuni` | `country`、`countries`、`countryByName`、`countryName`、`dependenciesOf`、`flag`、`continentName`、`continentReading`、`subregionName`、`fold`、`foldKana`、`isCountryCode`、`COUNTRY_CODES`、`COUNTRY_STATUSES`、`CONTINENTS`、`LANGUAGES`、`VERSION` と、型 `Country`、`CountryCode`、`CountryStatus`、`Continent`、`Language`、`CountriesOptions`、`CountryOrder`、`CountryNameOptions`、`Subdivision`、`SubdivisionType` |
| `@johnmorrisdotca/kuni/codes` | `COUNTRY_CODES`、`isCountryCode` と型 `CountryCode` |
| `@johnmorrisdotca/kuni/subdivisions` | `subdivisions`、`allSubdivisions`、`subdivision`、`subdivisionByShortCode`、`subdivisionByName`、`subdivisionsByName`、`subdivisionByFormerCode`、`subdivisionsByFormerCode`、`subdivisionTypeLabel`、`SUBDIVISION_TYPES` と、型 `Subdivision`、`SubdivisionType`、`Level`、`SubdivisionsOptions`、`SubdivisionByNameOptions` |
| `@johnmorrisdotca/kuni/subdivision-reforms` | `subdivisionReforms` と、型 `SubdivisionReform`、`SubdivisionReformUnit` |
| `@johnmorrisdotca/kuni/subdivisions/<code>` | その国の一覧。デフォルトエクスポートと `SUBDIVISIONS` の両方です |
| `@johnmorrisdotca/kuni/load` | `loadSubdivisions` と型 `Subdivision` |
| `@johnmorrisdotca/kuni/facts` | `facts`、`allFacts`、`distanceKm`、`FACTS_READ` と、型 `CountryFacts`、`LatLon`、`DrivingSide`、`WeekStart`、`MeasurementSystem`、`PaperSize`、`HourCycle` |
| `@johnmorrisdotca/kuni/trivia` | `trivia`, `allTrivia`, `TRIVIA_READ`, `CountryTrivia` |
| `@johnmorrisdotca/kuni/zones` | `subdivisionTimeZone`、`timeZoneAt` と型 `ZoneAnswer` |
| `@johnmorrisdotca/kuni/subdivision-facts` | `loadSubdivisionFacts` と、型 `SubdivisionFacts`、`LatLon` |
| `@johnmorrisdotca/kuni/subdivision-facts/<code>` | その国の行政区画のデータ。デフォルトエクスポートと `SUBDIVISION_FACTS` の両方です |
| `@johnmorrisdotca/kuni/withdrawn` | `withdrawn`、`withdrawnCountries`、`WITHDRAWN_READ` と型 `WithdrawnCountry` |
| `@johnmorrisdotca/kuni/capitals` | `capitalsOf`、`CAPITALS_READ` と、型 `CountryCapital`、`CapitalRole` |
| `@johnmorrisdotca/kuni/reserved` | `reservedPlace`、`reservedPlaces`、`RESERVED_KINDS`、`RESERVED_READ` と、型 `ReservedPlace`、`ReservedKind`、`ReservedPlacesOptions` |
| `@johnmorrisdotca/kuni/cities` | `citySet`、`loadCities`、`citiesOf`、`cityById`、`CITY_TIERS` と、型 `City`、`CityAt`、`CitySet`、`CitySource`、`CityTier`、`NearestOptions` |
| `@johnmorrisdotca/kuni/names/fr`, `@johnmorrisdotca/kuni/names/es`, `@johnmorrisdotca/kuni/names/de`, `@johnmorrisdotca/kuni/names/zh-Hans`, `@johnmorrisdotca/kuni/names/zh-Hant`, `@johnmorrisdotca/kuni/names/ko`, `@johnmorrisdotca/kuni/names/pt`, `@johnmorrisdotca/kuni/names/ar`, `@johnmorrisdotca/kuni/names/ru` | それぞれ：`names`（デフォルトエクスポートでもあります）と `countryName`、`countryVariants`、`countryByName`、`countries`、`fold`、型 `Names`、`NamedCountry`、`NamesLanguage`、`NamesListOptions`、`NamesNameOptions` |
| `@johnmorrisdotca/kuni/subdivision-names/es`, `@johnmorrisdotca/kuni/subdivision-names/de`, `@johnmorrisdotca/kuni/subdivision-names/zh-Hans`, `@johnmorrisdotca/kuni/subdivision-names/zh-Hant`, `@johnmorrisdotca/kuni/subdivision-names/fr`, `@johnmorrisdotca/kuni/subdivision-names/ko`, `@johnmorrisdotca/kuni/subdivision-names/pt`, `@johnmorrisdotca/kuni/subdivision-names/ar`, `@johnmorrisdotca/kuni/subdivision-names/ru` | それぞれ：`names`（デフォルトエクスポートでもあります）と `subdivisionName`、`subdivisionNameSource`、`subdivisionsByName`、`subdivisionByName`、`subdivisionsOf`、`count`、`fold`、型 `SubdivisionNames`、`NamedSubdivision`、`NameSource`、`SubdivisionNamesLanguage`、`SubdivisionNamesSearchOptions` |
| `@johnmorrisdotca/kuni/places` | `continents`、`countriesOf`、`searchPlaces`、`placeFacets`、`placeTagsMatching`、`TAGS`、`cityNamesOf` と、型 `CityName`、`PlaceContinent`、`PlaceFacets`、`PlaceHit`、`PlaceKind`、`PlaceTag`、`PlaceTagId`、`SearchPlacesOptions` |
| `@johnmorrisdotca/kuni/cities/capitals` | `capitalCities`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/1m` | `cities1m`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/100k` | `cities100k`, `CITIES_READ` |
| `@johnmorrisdotca/kuni/cities/<code>` | その国の都市。デフォルトエクスポートと `CITIES` の両方です |
| `@johnmorrisdotca/kuni/groupings` | `groupings`、`grouping`、`groupingsOf`、`membersOf`、`unknownMembersOf`、`GROUPING_KINDS` と、型 `Grouping`、`GroupingKind`、`GroupingMember`、`GroupingName`、`GroupingOther`、`GroupingSource`、`GroupingStatus`、`GroupingsOptions`、`GroupingDateOptions` |

国の形：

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

行政区画の形：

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

国のデータの形：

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

地域グループの形：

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

すべての関数は副作用がなく、返すオブジェクトはすべて凍結されています。正しくないコードや名前には `null`（または空の一覧）を返し、近いものを代わりに返すことはありません。
