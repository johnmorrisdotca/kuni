# The facts about subdivisions: what is known

Written by `pnpm data` (scripts/build-data.ts); do not edit by hand. The rules are at the top of
`scripts/subdivision-facts.ts`. Every figure is Wikidata's (CC0), from the snapshot
`wikidata-facts-2026-11-17.json`. The overrides below identify the seat of government among ambiguous capital entries. A missing or unresolved fact is `null`.

| Fact | Level 1 | All levels | Why the rest are null |
| --- | --- | --- | --- |
| capital | 3080 of 3594 | 4193 of 5050 | 606 none, 157 no item, 53 items disagree, 41 two capitals |
| population | 3148 of 3594 | 4293 of 5050 | 541 none, 157 no item, 59 items disagree |
| area | 3206 of 3594 | 4403 of 5050 | 347 none, 157 no item, 143 items disagree |
| point | 3497 of 3594 | 4810 of 5050 | 22 none, 157 no item, 61 items disagree |

*none*: Wikidata gives no such statement. *no item*: no current Wikidata item holds the code. *items disagree*:
two items hold the code (a city and the district of the same name) and give different values. *two capitals*:
Wikidata names two current capitals.

Capitals with a Japanese name: 3758; with a reading in kana: 46.

## Capitals named by hand

- **GB-EAL**, Q83726: [Ealing Council](https://www.ealing.gov.uk/download/downloads/id/20982/ealing_council_matter_9_q10.pdf#page=61) identifies Perceval House as its civic centre and main offices. The council's [address](https://www.ealing.gov.uk/site/scripts/location.php) places it in Ealing, within the borough of the same name. Read 2026-12-05.
- **JP-13**, Q179645: Tokyo's government sits in Shinjuku; Wikidata also names the former City of Tokyo (東京市).
- **NZ-TKI**, Q1972491: [Taranaki Regional Council](https://www.trc.govt.nz/assets/Documents/Core-documents/Annual-Report/2024-2025-Annual-Report-FINAL-Web-2025-09-25.pdf#page=135) lists its offices in Stratford, where it [holds council meetings](https://www.trc.govt.nz/council/news-and-events/council-news/watch-the-big-decisions-being-made-as-meetings-livestreamed). Read 2026-12-05.

## By country, level 1

| Country | Level 1 | Capital | Population | Area | Point |
| --- | --- | --- | --- | --- | --- |
| AD | 7 | 7 | 7 | 7 | 7 |
| AE | 7 | 7 | 7 | 7 | 7 |
| AF | 34 | 34 | 34 | 33 | 34 |
| AG | 8 | 6 | 8 | 8 | 8 |
| AL | 12 | 12 | 12 | 12 | 12 |
| AM | 11 | 10 | 11 | 11 | 11 |
| AO | 18 | 18 | 18 | 18 | 18 |
| AR | 24 | 23 | 24 | 24 | 24 |
| AT | 9 | 7 | 8 | 7 | 8 |
| AU | 8 | 8 | 8 | 8 | 8 |
| AZ | 70 | 60 | 68 | 69 | 69 |
| BA | 3 | 2 | 3 | 3 | 3 |
| BB | 11 | 0 | 11 | 11 | 11 |
| BD | 8 | 8 | 8 | 8 | 8 |
| BE | 3 | 3 | 3 | 3 | 3 |
| BF | 13 | 13 | 1 | 13 | 13 |
| BG | 28 | 28 | 28 | 28 | 28 |
| BH | 4 | 2 | 4 | 4 | 4 |
| BI | 18 | 18 | 18 | 18 | 18 |
| BJ | 12 | 11 | 4 | 12 | 12 |
| BN | 4 | 4 | 4 | 4 | 4 |
| BO | 9 | 9 | 9 | 9 | 9 |
| BQ | 3 | 3 | 3 | 3 | 3 |
| BR | 27 | 27 | 27 | 27 | 27 |
| BS | 32 | 19 | 12 | 11 | 31 |
| BT | 20 | 20 | 20 | 19 | 20 |
| BW | 16 | 10 | 13 | 11 | 16 |
| BY | 7 | 6 | 7 | 7 | 7 |
| BZ | 6 | 6 | 6 | 6 | 6 |
| CA | 13 | 12 | 13 | 13 | 13 |
| CD | 26 | 25 | 24 | 24 | 25 |
| CF | 17 | 16 | 17 | 16 | 17 |
| CG | 12 | 10 | 10 | 10 | 11 |
| CH | 26 | 25 | 26 | 26 | 26 |
| CI | 14 | 12 | 3 | 13 | 13 |
| CL | 16 | 16 | 16 | 16 | 16 |
| CM | 10 | 10 | 10 | 10 | 10 |
| CN | 34 | 30 | 23 | 32 | 33 |
| CO | 33 | 30 | 33 | 33 | 33 |
| CR | 7 | 7 | 7 | 7 | 7 |
| CU | 16 | 16 | 16 | 16 | 16 |
| CV | 2 | 0 | 0 | 0 | 2 |
| CY | 6 | 5 | 6 | 6 | 6 |
| CZ | 14 | 13 | 14 | 14 | 14 |
| DE | 16 | 14 | 16 | 16 | 16 |
| DJ | 6 | 5 | 2 | 6 | 6 |
| DK | 5 | 5 | 5 | 5 | 5 |
| DM | 10 | 2 | 10 | 10 | 10 |
| DO | 10 | 0 | 0 | 0 | 0 |
| DZ | 58 | 58 | 54 | 54 | 58 |
| EC | 24 | 24 | 24 | 24 | 24 |
| EE | 15 | 15 | 15 | 15 | 15 |
| EG | 27 | 27 | 27 | 27 | 27 |
| ER | 6 | 6 | 0 | 6 | 6 |
| ES | 19 | 13 | 15 | 15 | 15 |
| ET | 13 | 9 | 11 | 10 | 12 |
| FI | 19 | 19 | 19 | 19 | 19 |
| FJ | 5 | 5 | 1 | 2 | 5 |
| FM | 4 | 4 | 4 | 4 | 4 |
| FR | 26 | 24 | 26 | 26 | 26 |
| GA | 9 | 9 | 9 | 9 | 9 |
| GB | 4 | 4 | 4 | 4 | 4 |
| GD | 7 | 6 | 7 | 4 | 7 |
| GE | 12 | 11 | 12 | 12 | 12 |
| GH | 16 | 16 | 4 | 9 | 16 |
| GL | 5 | 5 | 5 | 5 | 5 |
| GM | 6 | 5 | 2 | 6 | 6 |
| GN | 8 | 7 | 4 | 8 | 8 |
| GQ | 2 | 2 | 1 | 1 | 2 |
| GR | 14 | 14 | 14 | 13 | 14 |
| GT | 22 | 22 | 22 | 22 | 22 |
| GW | 4 | 3 | 1 | 1 | 4 |
| GY | 10 | 9 | 10 | 10 | 10 |
| HN | 18 | 18 | 18 | 18 | 18 |
| HR | 21 | 20 | 21 | 19 | 21 |
| HT | 10 | 10 | 0 | 10 | 10 |
| HU | 43 | 19 | 43 | 28 | 43 |
| ID | 7 | 0 | 0 | 2 | 2 |
| IE | 4 | 1 | 3 | 3 | 4 |
| IL | 6 | 6 | 6 | 6 | 6 |
| IN | 36 | 31 | 34 | 35 | 36 |
| IQ | 16 | 15 | 15 | 15 | 15 |
| IR | 31 | 8 | 8 | 8 | 8 |
| IS | 8 | 8 | 8 | 8 | 8 |
| IT | 20 | 20 | 20 | 20 | 20 |
| JM | 14 | 14 | 14 | 14 | 14 |
| JO | 12 | 12 | 9 | 12 | 12 |
| JP | 47 | 47 | 47 | 46 | 47 |
| KE | 47 | 43 | 47 | 46 | 47 |
| KG | 9 | 7 | 9 | 9 | 9 |
| KH | 25 | 24 | 25 | 25 | 25 |
| KI | 3 | 3 | 3 | 2 | 3 |
| KM | 3 | 3 | 3 | 3 | 3 |
| KN | 2 | 2 | 2 | 2 | 2 |
| KP | 13 | 9 | 13 | 12 | 13 |
| KR | 17 | 11 | 17 | 17 | 17 |
| KW | 6 | 5 | 1 | 6 | 6 |
| KZ | 20 | 17 | 19 | 19 | 19 |
| LA | 18 | 17 | 17 | 18 | 18 |
| LB | 8 | 7 | 5 | 8 | 8 |
| LC | 10 | 4 | 9 | 8 | 10 |
| LI | 11 | 2 | 11 | 11 | 11 |
| LK | 9 | 9 | 9 | 9 | 9 |
| LR | 15 | 15 | 15 | 15 | 15 |
| LS | 10 | 10 | 10 | 10 | 10 |
| LT | 10 | 10 | 10 | 10 | 10 |
| LU | 12 | 12 | 12 | 0 | 12 |
| LV | 43 | 35 | 42 | 42 | 42 |
| LY | 22 | 21 | 4 | 11 | 22 |
| MA | 12 | 12 | 12 | 12 | 12 |
| MC | 17 | 1 | 3 | 9 | 12 |
| MD | 37 | 36 | 36 | 34 | 37 |
| ME | 25 | 25 | 25 | 24 | 25 |
| MG | 6 | 5 | 3 | 6 | 6 |
| MH | 2 | 0 | 0 | 2 | 2 |
| MK | 80 | 64 | 79 | 80 | 80 |
| ML | 11 | 10 | 8 | 11 | 11 |
| MM | 15 | 14 | 15 | 15 | 15 |
| MN | 22 | 20 | 22 | 22 | 22 |
| MR | 15 | 15 | 14 | 15 | 15 |
| MT | 68 | 0 | 68 | 67 | 68 |
| MU | 12 | 10 | 8 | 12 | 12 |
| MV | 21 | 20 | 5 | 4 | 21 |
| MW | 3 | 3 | 1 | 3 | 3 |
| MX | 32 | 31 | 32 | 32 | 32 |
| MY | 16 | 14 | 16 | 16 | 16 |
| MZ | 11 | 10 | 11 | 11 | 11 |
| NA | 14 | 14 | 14 | 14 | 14 |
| NE | 8 | 7 | 8 | 7 | 8 |
| NG | 37 | 37 | 37 | 37 | 37 |
| NI | 17 | 17 | 17 | 17 | 17 |
| NL | 18 | 17 | 18 | 18 | 18 |
| NO | 17 | 13 | 17 | 10 | 17 |
| NP | 7 | 5 | 6 | 6 | 6 |
| NR | 14 | 2 | 9 | 14 | 14 |
| NZ | 17 | 16 | 17 | 17 | 17 |
| OM | 11 | 10 | 11 | 11 | 11 |
| PA | 14 | 14 | 13 | 13 | 14 |
| PE | 26 | 26 | 26 | 26 | 25 |
| PG | 22 | 19 | 8 | 21 | 22 |
| PH | 17 | 14 | 16 | 15 | 16 |
| PK | 7 | 7 | 6 | 7 | 7 |
| PL | 16 | 15 | 16 | 16 | 16 |
| PS | 16 | 15 | 15 | 16 | 16 |
| PT | 20 | 19 | 20 | 16 | 20 |
| PW | 16 | 10 | 6 | 16 | 16 |
| PY | 18 | 17 | 18 | 18 | 18 |
| QA | 8 | 4 | 6 | 7 | 8 |
| RO | 42 | 41 | 42 | 42 | 42 |
| RS | 20 | 20 | 20 | 20 | 20 |
| RU | 83 | 81 | 82 | 82 | 82 |
| RW | 5 | 4 | 5 | 5 | 5 |
| SA | 13 | 13 | 13 | 13 | 13 |
| SB | 10 | 9 | 3 | 10 | 10 |
| SC | 27 | 0 | 2 | 16 | 25 |
| SD | 18 | 18 | 16 | 16 | 18 |
| SE | 21 | 21 | 21 | 3 | 21 |
| SG | 5 | 0 | 0 | 0 | 5 |
| SH | 3 | 3 | 0 | 0 | 3 |
| SI | 212 | 211 | 212 | 208 | 212 |
| SK | 8 | 8 | 8 | 8 | 8 |
| SL | 5 | 4 | 5 | 5 | 4 |
| SM | 9 | 0 | 9 | 9 | 9 |
| SN | 14 | 14 | 14 | 12 | 14 |
| SO | 18 | 17 | 7 | 12 | 17 |
| SR | 10 | 9 | 4 | 10 | 10 |
| SS | 10 | 10 | 10 | 10 | 10 |
| ST | 7 | 7 | 7 | 7 | 7 |
| SV | 14 | 13 | 14 | 14 | 14 |
| SY | 14 | 14 | 14 | 13 | 14 |
| SZ | 4 | 4 | 4 | 4 | 4 |
| TD | 23 | 22 | 23 | 21 | 23 |
| TG | 5 | 5 | 5 | 5 | 5 |
| TH | 78 | 74 | 78 | 76 | 78 |
| TJ | 5 | 4 | 5 | 5 | 5 |
| TL | 13 | 13 | 13 | 13 | 13 |
| TM | 6 | 5 | 6 | 6 | 6 |
| TN | 24 | 24 | 24 | 24 | 24 |
| TO | 5 | 5 | 1 | 2 | 5 |
| TR | 81 | 80 | 81 | 9 | 81 |
| TT | 15 | 10 | 6 | 10 | 15 |
| TV | 8 | 2 | 3 | 8 | 8 |
| TW | 22 | 18 | 22 | 22 | 22 |
| TZ | 31 | 31 | 31 | 31 | 31 |
| UA | 27 | 24 | 27 | 27 | 27 |
| UG | 4 | 3 | 4 | 4 | 4 |
| UM | 9 | 0 | 9 | 8 | 9 |
| US | 57 | 55 | 57 | 57 | 57 |
| UY | 19 | 18 | 19 | 19 | 19 |
| UZ | 14 | 13 | 12 | 13 | 14 |
| VC | 6 | 6 | 1 | 6 | 6 |
| VE | 25 | 23 | 17 | 24 | 24 |
| VN | 63 | 29 | 33 | 33 | 33 |
| VU | 6 | 6 | 2 | 6 | 6 |
| WF | 3 | 2 | 3 | 3 | 3 |
| WS | 11 | 4 | 2 | 2 | 11 |
| YE | 22 | 21 | 22 | 21 | 22 |
| ZA | 9 | 9 | 9 | 9 | 9 |
| ZM | 10 | 10 | 0 | 10 | 10 |
| ZW | 10 | 9 | 2 | 9 | 10 |
