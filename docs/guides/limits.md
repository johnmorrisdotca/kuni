---
title: Limits and coverage
section: explanation
order: 34
description: What the data holds, what is missing and where the names come from.
---

## Limits

| Limit | Value | Where |
| --- | --- | --- |
| Countries | 250: the 249 ISO 3166-1 codes and XK | `COUNTRY_CODES` |
| Subdivisions | 5,050 in 200 countries; 3,594 at level 1, 1,456 at level 2, none at level 3 | `allSubdivisions` |
| Japanese names of subdivisions | 3,542 of 3,594 at level 1 (3,376 from CLDR, 65 overrides, 101 from Wikidata); 4,766 of all 5,050 | `name.ja`, [docs/ja-gaps.md](../ja-gaps.md) |
| Kinds of place | known for 4,745 of 5,050; the rest are `null` | `type` |
| Readings in kana | Japan's 47 prefectures, and the 53 country names written with kanji | `reading` |
| Capitals | 245 of 250 countries, each in English and Japanese. 4,193 of 5,050 subdivisions (3,080 of 3,594 at the first level), 46 with kana readings | `capital`, `SubdivisionFacts.capital` |
| Population | 249 of 250 countries, 247 with a year; 4,293 of 5,050 subdivisions | `/facts`, `/subdivision-facts` |
| Area | 250 of 250 countries; 4,403 of 5,050 subdivisions | `areaKm2` |
| Coordinates | 250 of 250 countries, 245 capitals; 4,810 of 5,050 subdivisions | `point`, `capitalPoint` |
| Land borders | 327 pairs; 166 countries have one or more, 84 (islands, and Antarctica) none | `borders` |
| Trivia | inception 224 of 250, official languages 246, largest city 236 | `/trivia` |
| Olympic codes | 209 of 250 countries | `ioc` |
| Withdrawn countries | the 31 of ISO 3166-3, each with a successor | `/withdrawn` |
| Places outside ISO 3166-1 | 14, 12 with a parent | `/reserved` |
| Groupings | 7 continents, 30 UN M49 areas, 24 bodies, 16 informal, 31 inside a country | `/groupings` |
| Languages | English and Japanese | `LANGUAGES` |

Extra translations are available through `/names/<language>` and `/subdivision-names/<language>`. CLDR marks nearly all of its Japanese subdivision names "provisional"; where Wikidata names a place differently, CLDR's name is kept and the difference listed in [docs/disagreements.md](../disagreements.md) (226 of 4,313 compared) for review. CLDR's trailing brackets are taken off by a rule listed in [docs/name-rules.md](../name-rules.md). The Japanese names a reviewer found wrong (56) and the English names that failed the check against Wikidata's labels (59) are corrected by hand, with their reasons, in [docs/disagreements.md](../disagreements.md). Where ISO 3166-2 has changed since CLDR's release (Norway's counties of 2024), the codes follow ISO.
