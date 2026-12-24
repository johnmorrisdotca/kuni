---
title: Entry points
section: explanation
order: 31
description: Every import path, what it carries and its size.
---

## The entry points

| Entry | What it carries | Size (minified + gzip) |
| --- | --- | --- |
| `@johnmorrisdotca/kuni` | The 250 countries and the country lookups | 23.7 kB min+gzip |
| `@johnmorrisdotca/kuni/element` | `KuniCard`, `defineCard`, `KUNI_CARD_FIELDS`, `KUNI_CARD_OPTION_KEYS`, `readCardColors`; `KuniCardOptions` | 315.2 kB min+gzip |
| `@johnmorrisdotca/kuni/element/define` | registers the tag and re-exports the element API | 315.2 kB min+gzip |
| `@johnmorrisdotca/kuni/picker` | `KuniPicker`, `definePicker`, `KUNI_PICKER_FIELDS`; `KuniPickerValue`, `KuniPickerDetail` | 30.7 kB min+gzip at first |
| `@johnmorrisdotca/kuni/picker/define` | registers the tag and re-exports the picker API | 30.7 kB min+gzip at first |
| `@johnmorrisdotca/kuni/codes` | The 250 codes and `isCountryCode`, nothing else | 0.6 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivisions/<code>` | One country's subdivisions, every level (`/subdivisions/jp`, `/subdivisions/us`, lower case) | 0.5–5.1 kB; Japan 1.6 kB |
| `@johnmorrisdotca/kuni/load` | `loadSubdivisions(code)`, one dynamic import per country | 107.6 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivisions` | All 5,050 subdivisions and the subdivision lookups | 90.8 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-reforms` | `subdivisionReforms`: a dated note of a rearrangement, over the current codes | 1.4 kB min+gzip |
| `@johnmorrisdotca/kuni/facts` | Every country's population, area, coordinates, borders, driving side and conventions | 10.5 kB min+gzip |
| `@johnmorrisdotca/kuni/trivia` | `trivia(code)`: when a country began, its official languages, its largest city | 7.5 kB min+gzip |
| `@johnmorrisdotca/kuni/zones` | A subdivision's IANA time zone, and the zone at a point in a country | 26.9 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-facts` | `loadSubdivisionFacts(code)`, one dynamic import per country | 171.1 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-facts/<code>` | One country's subdivision facts (`/subdivision-facts/jp`) | 0.4–7.5 kB; Japan 2.4 kB |
| `@johnmorrisdotca/kuni/groupings` | The 108 groupings and their lookups | 17.9 kB min+gzip |
| `@johnmorrisdotca/kuni/withdrawn` | The 31 withdrawn countries (ISO 3166-3) and `withdrawn(code)` | 2.2 kB min+gzip |
| `@johnmorrisdotca/kuni/capitals` | `capitalsOf(code)`: the capitals, each with its role, of the countries that have more than one capital city | 1.0 kB min+gzip |
| `@johnmorrisdotca/kuni/reserved` | The 14 places outside ISO 3166-1 (reserved and user-assigned codes, de-facto states) and `reservedPlace(code)` | 1.6 kB min+gzip |
| `@johnmorrisdotca/kuni/cities` | `citySet`, `loadCities(...tiers)`, `citiesOf(code)` and `cityById(id)`: the lookups, with no city in it | 9.4 kB min+gzip (the docs site's figure counts every tier, which load on demand) |
| `@johnmorrisdotca/kuni/names/<language>` | The countries' names in one more language, from CLDR: French, Spanish, German, Simplified and Traditional Chinese, Korean, Portuguese, Arabic or Russian (`/names/fr`, `/names/zh-Hans`) | 3.8–4.5 kB gzip each |
| `@johnmorrisdotca/kuni/subdivision-names/<language>` | The subdivisions' names in French, Spanish, German, Simplified or Traditional Chinese or Korean, from CLDR and Wikidata, each with its source (`/subdivision-names/es`) | 33–46 kB gzip each (docs/bundle-size.json) |
| `@johnmorrisdotca/kuni/places` | `continents()`, `countriesOf(continent)`, `searchPlaces(text, { lang, limit, match, kinds, tag })`, `placeFacets` and `cityNamesOf(code)`, for a place chooser | 73.9 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/capitals` | Every capital, of a country or of a subdivision | 188.2 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/1m` | The cities of a million people or more (capitals too) | 34.4 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/100k` | Cities with 100,000 to under 1 million people (capitals too) | 210.4 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/<code>` | One country's cities, every tier together (`/cities/jp`) | 2.9–154 kB gzip (China the largest, then the United States, 123 kB); Japan 37 kB |
