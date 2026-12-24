---
title: Moving from country-state-city
section: how-to
order: 2
description: What you gain and lose, a picker to paste in, every old call beside the new one, and how to keep saved values.
---

Kuni has the same three lists (countries, states, cities) in small files that load when they are needed, under the MIT licence. It also has a ready-made picker. It does not have every town.

| | country-state-city 3.2.1 | Kuni |
| --- | --- | --- |
| Countries | 250 | 250 |
| States, provinces and so on | 4,963 | 5,050 ISO 3166-2 codes, 3,594 of them first level |
| Cities and towns | 148,038 | 30,482 (capitals, and about 15,000 people or more) |
| Download for three fields, Canada | 2,283 kB | 54 kB |
| State and country names in Japanese | no | yes, where a source has them |
| Data loading | on import, synchronous | on demand, `await` |
| Licence | GPL-3.0 | MIT (data sources in [NOTICE](../../NOTICE.md)) |
| Last release | September 2023 | see the [changelog](../../CHANGELOG.md) |

## What is missing

- **Small towns and villages.** Kuni lists capitals and places of about 15,000 people or more. In Ontario, the old package has 239 entries and Kuni has 69. The picker takes a typed name that is not listed, but it cannot check it.
- **Some older divisions.** 444 of the old package's 4,963 state codes have no current ISO 3166-2 equivalent that Kuni can find. Most are in North Macedonia, Latvia, Albania, the United Kingdom and Greece.
- **A state for every city.** 1,254 of 30,359 cities in countries with subdivisions have none.
- **Time zone offsets in the data.** Kuni stores IANA zone names. Ask `Intl` for the offset, as below.
- Neither package has postal codes or state flags.

Stay with country-state-city if you need people to pick a village from a list or need to check that a town exists, if your saved data depends on its older divisions, or if you need synchronous city lists on a server where download size does not matter.

## The picker

Save this as an HTML file, or paste the script and the tag into a page. This address works from the first Kuni release that includes the picker.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Country, state and city</title>
    <script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kuni@1/dist/picker-define.js"></script>
  </head>
  <body>
    <form>
      <kuni-picker first="CA US" required></kuni-picker>
      <button>Send</button>
    </form>
    <script type="module">
      document.querySelector("kuni-picker").addEventListener("change", (event) => console.log(event.detail));
    </script>
  </body>
</html>
```

The form sends `country` (`CA`), `state` (`CA-ON`) and `city` (the name). `change` carries the same values with the names and, where the city is listed, its id. In React, Vue, Svelte and Angular, see [frameworks](frameworks.md#the-country-state-and-city-picker).

| Attribute | Effect |
| --- | --- |
| `country`, `state`, `city` | Saved values to start with; `reset` returns to them |
| `first="CA US"` | Countries at the top of the list |
| `countries="CA US JP"` | The only countries offered |
| `fields="country state"` | The fields shown: `country`, `state`, `city` |
| `required`, `disabled` | As on any form field |
| `lang="ja"`, `theme="dark"` | Language (`en`, `ja`) and colours (`light`, `dark`, `auto`) |
| `country-field`, `state-field`, `city-field` | The names the form sends |
| `city-id-field` | Also send the city's id under this name |

Style it with `::part(label)`, `::part(select)`, `::part(input)` and `::part(hint)`, and the custom properties `--kuni-picker-columns`, `--kuni-picker-gap`, `--kuni-picker-height`, `--kuni-picker-radius`, `--kuni-picker-border`, `--kuni-picker-background`, `--kuni-picker-color`, `--kuni-picker-accent` and `--kuni-picker-font`.

The state field lists the first level only. The United Kingdom therefore shows England, Northern Ireland, Scotland and Wales, and France shows regions, not departments. A saved code of a lower level, such as a county, is kept and shown.

## Every function, and what to write now

| country-state-city | Kuni |
| --- | --- |
| `Country.getAllCountries()` | `countries()` |
| `Country.getCountryByCode("CA")` | `country("CA")` |
| `Country.sortByIsoCode(list)` | `countries()` |
| `State.getStatesOfCountry("CA")` | `await loadSubdivisions("CA")` |
| `State.getStateByCodeAndCountry("ON", "CA")` | `subdivision("CA-ON")` |
| `State.getStateByCode("ON")` | `allSubdivisions().filter((one) => one.shortCode === "ON")` |
| `State.getAllStates()` | `allSubdivisions()` |
| `State.sortByIsoCode(list)` | `[...list].sort((a, b) => a.shortCode.localeCompare(b.shortCode))` |
| `City.getCitiesOfCountry("CA")` | `await citiesOf("CA")` |
| `City.getCitiesOfState("CA", "ON")` | `citySet(await citiesOf("CA")).inSubdivision("CA-ON")` |
| `City.getAllCities()` | `(await loadCities("capitals", "1m", "100k", "15k")).cities` |
| `City.sortByStateAndName(list)` | `[...list].sort(…)` |

`getStateByCode` is deprecated in the old package. All of the replacements, run together:

```ts
import { countries, country } from "@johnmorrisdotca/kuni";
import { citiesOf, citySet, loadCities } from "@johnmorrisdotca/kuni/cities";
import { facts } from "@johnmorrisdotca/kuni/facts";
import { loadSubdivisions } from "@johnmorrisdotca/kuni/load";
import { allSubdivisions, subdivision } from "@johnmorrisdotca/kuni/subdivisions";

// Countries
const all = countries();
const canada = country("CA")!;
console.log(all.length, all[0]!.alpha2); // 250 "AD"
console.log(canada.name.en, canada.callingCode, canada.currency, canada.flag); // "Canada" "+1" ["CAD"] "🇨🇦"
console.log(facts("CA")?.point, canada.zones?.includes("America/Toronto")); // { lat: 56, lon: -109 } true

// States
const provinces = (await loadSubdivisions("CA"))!;
console.log(provinces.length, provinces[0]!.code); // 13 "CA-AB"
console.log(subdivision("CA-ON")?.name.en); // "Ontario"
console.log(allSubdivisions().filter((one) => one.shortCode === "ON").map((one) => one.code));
console.log(allSubdivisions().length); // 5050
console.log([...provinces].sort((a, b) => a.shortCode.localeCompare(b.shortCode))[0]!.shortCode); // "AB"

// Cities
const cities = (await citiesOf("CA"))!;
console.log(cities.length, cities[0]!.name.en); // 239 "Toronto"
console.log(citySet(cities).inSubdivision("CA-ON").length); // 69
console.log((await loadCities("capitals", "1m", "100k", "15k")).cities.length); // 30482
const byStateAndName = [...cities].sort((a, b) => (a.subdivision ?? "").localeCompare(b.subdivision ?? "") || a.name.en.localeCompare(b.name.en));
console.log(byStateAndName[0]!.subdivision); // null, since a few cities have no state
```

The fields change too:

| Old | New |
| --- | --- |
| `isoCode` (country) | `alpha2` |
| `isoCode` (state) | `code` (`CA-ON`) or `shortCode` (`ON`) |
| `name` | `name.en`, `name.ja` |
| `phonecode` (`"1"`) | `callingCode` (`"+1"`) |
| `currency` (`"CAD"`) | `currency` (`["CAD"]`) |
| `latitude`, `longitude` (strings) | `facts(code).point` for a country, `loadSubdivisionFacts` for states, `lat` and `lon` on a city (numbers) |
| `timezones` | `zones` (IANA names) |
| `countryCode`, `stateCode` (city) | `country`, `subdivision` (`CA-ON`) |

For an offset such as `GMT-05:00`:

```ts
const offset = new Intl.DateTimeFormat("en", { timeZone: "America/Toronto", timeZoneName: "longOffset" }).formatToParts(new Date(Date.UTC(2026, 0, 1))).find((part) => part.type === "timeZoneName")?.value;
console.log(offset); // "GMT-05:00"
```

## Codes and saved values

Country codes are the same. State codes are not: the old package stores `ON`, Kuni stores `CA-ON`. Adding the country and a hyphen is not enough, because some codes now mean another place. In Iran and Algeria, for example, the same number names a different province in the two lists.

Convert with the name as well as the code. If you saved only codes, take each name from the old package with `State.getStateByCodeAndCountry` while it is still installed.

```ts
import { subdivision, subdivisionByFormerCode, subdivisionsByName } from "@johnmorrisdotca/kuni/subdivisions";

function toKuni(country: string, state: string, name?: string): { code: string | null; by: "both" | "name" | "code" | null } {
  const code = `${country}-${state}`;
  const named = name ? subdivisionsByName(name, { country }).map((one) => one.code) : [];
  if (named.includes(code)) return { code, by: "both" };
  if (named.length === 1) return { code: named[0]!, by: "name" };
  const kept = subdivision(code) ?? subdivisionByFormerCode(code);
  return kept === null ? { code: null, by: null } : { code: kept.code, by: "code" };
}

console.log(toKuni("CA", "ON", "Ontario")); // { code: "CA-ON", by: "both" }
console.log(toKuni("IN", "OR", "Odisha")); // { code: "IN-OD", by: "name" }
console.log(toKuni("IR", "01", "Gilan")); // { code: "IR-19", by: "name" }
console.log(toKuni("GB", "ANT", "Antrim")); // { code: null, by: null }
```

Run it on a copy of your data first. Over all 4,963 states of the old package: 2,167 matched by code and name (`both`), 57 moved to another code by their name (`name`), 2,295 matched by code only, mostly where the two spell the name differently (`code`), and 444 had no match (`null`). Look at every `name` and `null` row, and sample the `code` rows. Saved city names can stay as they are.

## How the numbers were measured

Measured on 2026-12-24 with Node 26.15.1 and esbuild 0.28.2, on country-state-city 3.2.1 from npm and the Kuni build of that day. Each entry file was bundled with `esbuild --bundle --minify --format=esm --splitting`, and each file was compressed with gzip level 9. 1 kB is 1,000 bytes. The counts are the lengths of what the public functions return.

| Download, gzipped | country-state-city | Kuni picker |
| --- | --- | --- |
| Before anything is chosen (country list) | 13 kB (`Country` only) | 31 kB |
| Country and state lists, Canada | 129 kB | 32 kB |
| All three fields, Canada | 2,283 kB | 54 kB |
| All three fields, United States | 2,283 kB | 163 kB |

The old package is smaller if you only ever need the country list. Importing `City` brings every city of every country; it has no file per country.

Time from import to the first lists (countries, Canada's states and cities), the median of 9 fresh Node processes reading local bundles: 224 ms for country-state-city and 16 ms for Kuni. Network time is not included, and the machine was busy.
