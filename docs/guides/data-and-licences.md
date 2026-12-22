---
title: Data and licences
section: explanation
order: 36
description: Where each kind of data came from and its licence.
---

## Data and licences

| What | From | Licence |
| --- | --- | --- |
| Country names, short and variant forms, codes, currencies, continents (UN M49) and subregions | Unicode CLDR 48.2 (`cldr-core`, `cldr-localenames-full`) | Unicode-3.0 |
| Subdivision codes, names, levels and parents | Unicode CLDR 48.2 (`common/subdivisions`, validity and containment) | Unicode-3.0 |
| Japanese names CLDR lacks, prefecture readings, calling codes, kinds of place | Wikidata, a snapshot of 2026-10-09 | CC0 |
| Own names, capitals, languages | countries-list 3.4.1 | MIT |
| Time zones and top-level domains | IANA tzdb 2026e `zone.tab`, IANA's TLD list | Public domain; a list of facts |
| Population, one year (2025); four disputed rows and the gaps stay Wikidata's | World Bank, World Development Indicators, SP.POP.TOTL, read 2026-11-23 | CC BY 4.0 |
| Capitals in Japanese, coordinates, area, driving side, borders, subdivisions' capitals and figures, and the dates members joined bodies | Wikidata, the dump of 2026-11-17 (`data-sources/wikidata-facts-2026-11-17.json`) | CC0 |
| Land borders, confirmed | Natural Earth 5.1.2 admin-0 at 1:50m (1:10m for the smallest), as drawn by Chizu 2.3.0 (a development dependency of the build, never of the package) | Public domain (Natural Earth); MIT (Chizu) |
| First day of the week, measurement system, paper size, clock; UN M49; the UN's members | Unicode CLDR 48.2 (`cldr-core`) | Unicode-3.0 |
| The bodies' members, the informal groupings and the regions inside a country | written for this package from each body's own list, with reading dates (`scripts/groupings-config.ts`) | MIT; lists of facts |
| IOC codes, and the withdrawn countries' names | Wikidata, a snapshot of 2026-10-10 (`data-sources/wikidata-codes-2026-10-10.json`) | CC0 |
| The places outside ISO 3166-1 | IANA's Language Subtag Registry, Unicode CLDR 48.2, Wikidata (2026-11-17) and country-flag-icons 1.6.20 | A list of facts; Unicode-3.0; CC0; MIT |
| The cities: names, coordinates, populations with dates, countries, subdivisions, capitals | Wikidata, a snapshot of 2026-11-11 (`data-sources/wikidata-cities-2026-11-11.json`) | CC0 |
| The cities: a Japanese name, a population or a point Wikidata lacks, capital classes, and the places Wikidata has no item for | Natural Earth 5.1.2 10m Populated Places, from its own release (`data-sources/natural-earth-populated-places-5.1.2.json`) | Public domain |
| The cities' time zones | IANA's tzdb 2026e `zone.tab` and Wikidata's zones of the subdivisions, as `/zones` has them (not Natural Earth's TIMEZONE column) | Public domain; CC0 |
| The cities' elevations | Wikidata, a snapshot of 2026-11-13 (`data-sources/wikidata-city-elevations-2026-11-13.json`) | CC0 |
| The withdrawn countries' codes, years and successors | ISO 3166-3's published list, transcribed once (`scripts/withdrawn-config.ts`) | A list of facts |
| Aliases, a few readings and 56 corrected Japanese subdivision names | written for this package | MIT |

[NOTICE.md](../../NOTICE.md) carries the Unicode licence text and says what was changed, and [data-sources/README.md](../../data-sources/README.md) says where every input came from and how to refresh it. Nothing under ODbL, CC BY-SA or the GPL is used, so the dataset is shipped under MIT with those notices.
