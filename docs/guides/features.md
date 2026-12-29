---
title: Features
section: explanation
order: 30
description: What Kuni holds and does, one feature at a time.
---

## Features

### What's in it

- **Every country.** The 249 ISO 3166-1 codes and Kosovo (XK, user-assigned), each with alpha-2, alpha-3 and numeric codes, its flag, continent, UN M49 subregion, calling code, currencies, top-level domain, capital, time zones and languages.
- **Country status.** Filter by UN membership or observer status. For territories, `sovereign` gives the state’s code and `type` describes the arrangement in English and Japanese. The [status report](../status.md) explains disputed cases.
- **Every subdivision.** 5,050 ISO 3166-2 codes in 200 countries: 3,594 at the first level and 1,456 below it (France's departments in its regions, England's councils in England), each with its level and parent.
- **English and Japanese names** from Unicode CLDR 48.2, with CLDR's short forms (UK, アメリカ) and variants (Ivory Coast, 象牙海岸). Japanese names for 3,542 of the 3,594 first-level subdivisions, with `null` where a name is unavailable.
- **Country names in nine more languages** (`/names/<language>`): French, Spanish, German, Simplified and Traditional Chinese, Korean, Portuguese, Arabic and Russian, from CLDR, each its own small entry (about 4 kB gzip). [Country names in more languages](./country-names-in-more-languages.md).
- **Subdivision names in nine more languages** (`/subdivision-names/<language>`): French, Spanish, German, Simplified and Traditional Chinese, Korean, Portuguese, Arabic and Russian, from Unicode CLDR (and, for Spanish, German and Chinese, Wikidata labels), each its own entry, each name saying where it came from. A name neither source has is `null`: no machine translation. [Subdivision names in more languages](./subdivision-names-in-more-languages.md).
- **Found by what somebody typed.** Case, accents, full-width letters, half-width kana and hiragana or katakana are folded away, and the aliases people use (Holland, UK, Burma, 米国) are known.
- **Kinds of place**: prefecture, state, province, region and some thirty more, read from Wikidata, with the Japanese word for each (県, 州, 省) where a country's names agree on one.
- **Capitals.** English and Japanese names for 245 country capitals (東京, キーウ) and capital records for 4,193 subdivisions. The subdivision records include 3,758 Japanese names and 46 kana readings. [Subdivision facts](../subdivision-facts.md).
- **Facts with their dates** (`/facts`): population and area with their years where available, coordinates of the country and its capital, land borders (confirmed by Natural Earth's outlines, so islands have none), the side of the road it drives on, and CLDR's first day of the week, measurement system, paper size and clock. `distanceKm` between two points.
- **Trivia** (`/trivia`): when each country began as Wikidata has it, the languages that are official there and its largest city by the people of the city itself, not its urban area (Sydney, Toronto; Rome, not Milan). [docs/trivia.md](../trivia.md) lists what is missing.
- **Facts about subdivisions** (`/subdivision-facts`): each one's capital, population, area and coordinates, one country at a time; complete for Japan's 47 prefectures.
- **Capitals with a role** (`/capitals`): for the nine countries with more than one capital city or a capital that `capital` does not name alone, each city with its role (official, administrative, legislative, judicial, seat, political or economic) as the country's own government or law gives it; `null` for every other country. `docs/capitals.md` lists them.
- **Withdrawn countries** (`/withdrawn`): the 31 entries of ISO 3166-3 (SU, YU, CS, DD, ZR and the rest), each with the codes it held, its name in English and Japanese, the years the code was in force and the codes for what came after it. They are never in `countries()`, so a picker does not offer the Soviet Union; a lookup by an old code says what it was.
- **Places outside ISO 3166-1** (`/reserved`): the 14 places with a code or a flag in common use that are no country: seven reserved codes (AC, CP, CQ, DG, EA, IC, TA), three user-assigned (XA, XC, XO) and four de-facto states, each with its names and the state it lies in or is claimed by. They are never in `countries()`. [docs/reserved.md](../reserved.md) lists them.
- **Cities** (`/cities`): load capitals (`/cities/capitals`), cities of at least a million people (`/cities/1m`), cities of 100,000 to under a million (`/cities/100k`), or cities of 15,000 to under 100,000 (`loadCities("15k")`). Use `/cities/<code>` for one country's cities. Each record has an ID, names, coordinates and available facts such as population, time zone and elevation. `citySet` finds a city by ID or by its distance from a point. [City coverage](../cities.md).
- **Olympic codes**: `country(code).ioc` is the International Olympic Committee's three-letter code ("JPN", "GER" for Germany, "SUI" for Switzerland) for the 209 countries that have one.
- **Groupings** (`/groupings`): the seven continents, the 30 UN M49 areas, 24 international bodies (the UN, the EU, the euro area, Schengen, NATO, ASEAN, the Francophonie and more) with the days members joined and left, 16 informal groupings (the Middle East, the Balkans, the Sahel) each with its definition, and regions inside a country (Japan's 地方, the US Census regions).
- **Small where it matters.** The countries and lookups are 23.7 kB minified and gzipped; one country's subdivisions are their own entry (Japan's 47, measured separately) or a dynamic import.
- **Typed, frozen, pure and the same everywhere.** ESM and CommonJS, types for both, no dependencies, no network and no `Intl`. Every export carries a doc comment with a runnable example, which an editor shows on hover and the tests run.
- **A demo to use, not just to read.** A page for each country, two countries compared, every country in a sortable table, the groupings explorer, fourteen seeded quizzes, a country and region form widget with its code to copy, and the data's quality in the open, each at an address of its own and downloadable as CSV, JSON, text, a Markdown table or SQL: [the demo](https://johnmorrisdotca.github.io/kuni/).
- **Never a guess.** A value no source gives is `null`, with the reason written down (`docs/facts.md`, `docs/subdivision-facts.md`, `docs/ja-gaps.md`), never a plausible filler.

[Build a country or subdivision card](https://johnmorrisdotca.github.io/kuni/builder.html). The [embed guide](../embeds.md) covers its fields, properties and messages. Cards support per-place `colors` and `capital="off"` for the native Chizu map; capital text stays separate. [Map colours and markers](../embeds.md#map-colours-and-markers).
