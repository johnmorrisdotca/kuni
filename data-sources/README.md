# The inputs

Everything `pnpm data` (`scripts/build-data.ts`) reads that is not an npm package is kept here, so that the
build never touches the network and makes the same data from the same files every time. `sources.json` lists
each file with the address it came from, the day it was read and its SHA-256; the build refuses a file whose
bytes are not the recorded ones.

| File | From | Read | Licence |
| --- | --- | --- | --- |
| `cldr/release-48-2/subdivisions-en.xml` | https://raw.githubusercontent.com/unicode-org/cldr/release-48-2/common/subdivisions/en.xml | 2026-10-09 | Unicode-3.0 |
| `cldr/release-48-2/subdivisions-ja.xml` | https://raw.githubusercontent.com/unicode-org/cldr/release-48-2/common/subdivisions/ja.xml | 2026-10-09 | Unicode-3.0 |
| `cldr/release-48-2/validity-subdivision.xml` | https://raw.githubusercontent.com/unicode-org/cldr/release-48-2/common/validity/subdivision.xml | 2026-10-09 | Unicode-3.0 |
| `iana/tzdb-2026e/zone.tab` | https://data.iana.org/time-zones/tzdb-2026e/zone.tab | 2026-10-09 | Public domain |
| `iana/tlds-alpha-by-domain.txt` | https://data.iana.org/TLD/tlds-alpha-by-domain.txt (version 2026100900) | 2026-10-09 | IANA, a list of facts |
| `wikidata-2026-11-11.json` | [Wikimedia truthy bulk dump](https://dumps.wikimedia.org/wikidatawiki/entities/), [dated changes](../docs/wikidata-dump-diff.md) | 2026-11-11 | CC0 |
| `wikidata-facts-2026-11-17.json` | https://dumps.wikimedia.org/wikidatawiki/entities/latest-all.json.bz2, read from the dump, not the query service | 2026-11-17 | CC0 |
| `wikidata-codes-2026-11-01.json` | [Wikimedia indexed multistream dump](https://dumps.wikimedia.org/wikidatawiki/20261101/), [dated changes](../docs/wikidata-codes-dump-diff.md) | 2026-11-01 | CC0 |
| `wikidata-status-2026-11-17.json` | https://query.wikidata.org/sparql, the queries written in the file (`pnpm data:status`): what each ISO 3166-1 code's item is an instance of (P31), the country it is in (P17) and who claims it (P1336) | 2026-11-17 | CC0 |
| `iana/language-subtag-regions.json` | https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry (File-Date 2026-09-17), cut down to its two-letter region subtags: subtag, description, added, deprecated (`pnpm data:reserved`) | 2026-11-17 | IANA, a registry of facts |
| `wikidata-reserved-2026-11-17.json` | https://query.wikidata.org/sparql, the queries written in the file (`pnpm data:reserved`): the places of the `/reserved` entry | 2026-11-17 | CC0 |
| `wikidata-trivia-2026-11-17.json` | the snapshot already in the repository: when each ISO 3166-1 code's item began (P571, best rank). Not fetched again | 2026-11-17 | CC0 |
| `wikidata-cities-<day>.json` | https://query.wikidata.org/sparql, the queries written in the file | the day it was read | CC0 |
| `wikidata-cities-extra-<day>.json` | https://query.wikidata.org/sparql, the queries written in the file (`node scripts/fetch-cities-extra.ts`): the cities whose only class is no kind of settlement (a municipality of the Netherlands, as Nijmegen is; a commune of France, as Les Abymes is; a local council of Malta; a commune of French Polynesia; a district of the Turks and Caicos Islands), in the main snapshot's columns | the day it was read | CC0 |
| `wikidata-city-populations-<day>.json` | https://query.wikidata.org/sparql, the queries written in the file (`pnpm data:populations`): each city item's population statements (P1082) that are not deprecated, with rank, day (P585), method (P459) and the hosts of the reference URLs (P854), and the items that are an island, an atoll, a reef island or an archipelago (P31) | the day it was read | CC0 |
| `wikidata-city-readings-<day>.json` | https://query.wikidata.org/sparql, the query written in the file (`node scripts/fetch-readings.ts`): each city's name in kana (P1814, best rank), for the cities with a Japanese label | the day it was read | CC0 |
| `japan-post-municipalities-<day>.json` | https://www.post.japanpost.jp/service/search/zipcode/download/utf/zip/utf_ken_all.zip (`node scripts/fetch-japan-post.ts`): each municipality of Japan once, its local government code, prefecture, name and reading in katakana | the day it was read | No copyright claimed (NOTICE.md) |
| `wikidata-metros-<day>.json` | https://query.wikidata.org/sparql, the queries written in the file (`node scripts/fetch-metros.ts`) | the day it was read | CC0 |
| `wikidata-zones-<day>.json` | https://query.wikidata.org/sparql, the query written in the file (`node scripts/fetch-zones.ts`) | the day it was read | CC0 |
| `wikidata-city-elevations-<day>.json` | https://query.wikidata.org/sparql, the query written in the file (`node scripts/fetch-city-elevations.ts`): the elevation above sea level (P2044, best rank, in metres) of each city item | the day it was read | CC0 |
| `urban-areas-<day>.json` | Statistics Canada Tables 17-10-0148-01 and 98-10-0003-01, the U.S. Census Bureau's `cbsa-est2024-alldata.csv`, and the OECD Data Explorer's `DSD_FUA_DEMO@DF_AGE_SEX`, cut to each area's code, name and latest population and Canada's municipalities by area (`node scripts/fetch-urban.ts`) | the day it was read | Statistics Canada Open Licence; public domain (U.S. government work); OECD Terms and Conditions, section 3: each credit is in the file and in NOTICE.md |
| `world-bank-sp-pop-totl-2025.json` | World Bank, World Development Indicators, SP.POP.TOTL, CC BY 4.0, dataset page read 2026-11-23 (https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators). The file is the API answer https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?date=2025&format=json&per_page=20000 (`node scripts/fetch-sources.ts world-bank`) | 2026-11-19 | CC BY 4.0; the credit is in NOTICE.md |
| `statcan-cma-2021.json` | https://www150.statcan.gc.ca/n1/tbl/csv/98100005-eng.zip, Statistics Canada Table 98-10-0005-01, cut to name, province, DGUID, kind and 2021 population (`node scripts/fetch-statcan.ts`) | 2026-11-11 | Statistics Canada Open Licence; the credit is in the file and in NOTICE.md |
| `natural-earth-populated-places-5.1.2.json` | https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places.geojson, cut down to the columns the build uses | the day it was read | Public domain |
| `city-ids.json`, `city-id-aliases.json` | `city-ids.json` is written by `pnpm data:record-ids`, at a release, and holds every id a release has had; `city-id-aliases.json` is written by hand: an id that is no longer a city's, with the id it was merged into, or null | | MIT |
| `expected-ja-gaps.json` | Written by `pnpm data:report --accept`: the subdivisions with no Japanese name | | MIT |

The CLDR files are from the release tag `release-48-2`, the same release as the `cldr-core` and
`cldr-localenames-full` packages (48.2.0) the build also reads. The time-zone table is from the tagged tzdb
release 2026e. The TLD list has no release: IANA keeps one current file, and its first line names its version.

## Refreshing them

```sh
pnpm data:fetch       # the CLDR and IANA files, again, and their lines in sources.json
pnpm data:wikidata <day>  # rebuild names from a completed local dump subset
pnpm data:facts <file>   # rebuild facts from a dated local bulk-dump extract
pnpm data:codes <file>   # rebuild IOC and withdrawn codes from a dated local bulk-dump extract
pnpm data:status      # a new Wikidata snapshot of what each country code is and whose, named for the day; the old one is removed
pnpm data:reserved    # IANA's region subtags again and a new Wikidata snapshot of the places outside ISO 3166-1, named for the day; the old one is removed
pnpm data:trivia      # rebuilds /trivia from the snapshot already in the repository; it does not ask Wikidata
pnpm data:cities      # a new Wikidata snapshot of the cities and Natural Earth's populated places, named for the day; one query at a time, by hand
pnpm data:elevations  # a new Wikidata snapshot of the cities' elevations (P2044), named for the day; about 140 queries, one at a time, by hand
pnpm data:populations # a new Wikidata snapshot of what each city's population figures rest on, named for the day; about 140 queries, one at a time, by hand
pnpm data             # rebuild src/data/ from what is here
pnpm data:report      # the coverage, and docs/ja-gaps.md
```

A new CLDR release means changing `CLDR_TAG` in `scripts/fetch-sources.ts` and `scripts/build-data.ts` and the
two CLDR versions in `package.json` together.

## The Wikidata snapshot

`wikidata-<day>.json` holds these fields from Wikimedia's truthy bulk dump, grouped by code:

- for every ISO 3166-2 code (P300, deprecated statements left out): the item, its Japanese label, its name in
  kana (P1814) and the classes it is an instance of (P31) with their English labels;
- for every ISO 3166-1 alpha-2 code (P297): the item, its Japanese label, its name in kana and its calling
  code (P474).

Run `node scripts/extract-dump-subset.ts --day <day>` first to stream the dump and keep only the item IDs already present in the package's snapshots. Use the same cache directory (`KUNI_DATA_CACHE`) and subset name when running `pnpm data:wikidata <day>`. The names snapshot and [change report](../docs/wikidata-dump-diff.md) use the date recorded inside the dump. If the dump lacks an item or does not confirm its code at best rank, the previous row is kept and listed in the report.

公開ダンプから既存の項目 ID のデータを抽出し、ダンプの日付と変更された値を比較表に記録します。ダンプでコードを確認できない項目には、以前の値を引き継ぎます。

Wikidata's structured data is CC0 (https://www.wikidata.org/wiki/Wikidata:Licensing).

## The Wikidata codes snapshot

`wikidata-codes-<day>.json` holds these fields for the pinned items:

- for every ISO 3166-1 alpha-2 code (P297, deprecated statements left out): the International Olympic Committee country code (P984);
- for every item with an ISO 3166-3 code (P773): its English and Japanese labels (used for the names), and, kept in the snapshot but not used to make records, when it began (P571) and ended (P576), every alpha-2 (P297), alpha-3 (P298) and numeric (P299) code it held with the rank, start and end of each statement, and the items that replaced it (P1366) or followed it (P156).

To refresh the file, choose a date whose indexed multistream dump is complete on [Wikimedia's dump site](https://dumps.wikimedia.org/wikidatawiki/). The extractor reads the index as a stream and requests only compressed blocks containing the pinned items. It emits only the matching structured data. The writer records the dump date and every changed field in `docs/wikidata-codes-dump-diff.md`.

```sh
mkdir -p .cities-cache
pnpm --silent data:codes --ids > .cities-cache/code-ids.json
python3 scripts/extract-wikidata-code-items.py YYYY-MM-DD .cities-cache/code-ids.json > .cities-cache/code-items.json
pnpm data:codes .cities-cache/code-items.json
```

IOC コードと廃止コードの更新には、Wikimedia の日付付きマルチストリームダンプを使います。索引で対象の項目を含む範囲を選び、変更された値とダンプの日付を比較表に記録します。

`scripts/withdrawn.ts` turns them into the `/withdrawn` entry and the `ioc` field and stops with every problem listed when a record cannot be stood behind; `scripts/withdrawn-config.ts` holds ISO 3166-3's table (the withdrawn countries' codes, years and successors, which are not Wikidata's) and the few name fixes, each with its reason, and `docs/withdrawn.md` lists them.

## The Wikidata status snapshot

`wikidata-status-<day>.json` (`scripts/fetch-wikidata-status.ts`) holds the answers to the three queries written in it, grouped by code, one line a code, each row's columns named in its `columns`: for every ISO 3166-1 alpha-2 code (P297, deprecated statements left out), what the item is an instance of (P31) with the class's English and Japanese labels, the country it is in (P17) with the alpha-2 code that country holds, and who claims it (P1336), each with the statement's rank and end. `scripts/status.ts` turns the first two into `status`, `sovereign` and `type` and stops with every problem listed when one cannot be stood behind; `scripts/status-config.ts` holds the rules and the few choices, each with its reason, and `docs/status.md` lists them. The claims are kept in the snapshot and make no record.
## The reserved places

`iana/language-subtag-regions.json` and `wikidata-reserved-<day>.json` (`scripts/fetch-reserved.ts`) are the inputs of the `/reserved` entry. The first is IANA's Language Subtag Registry cut down to its two-letter region subtags; the SHA-256 of the whole file at the address is in `sources.json`. The second holds the answers to the six queries written in it, for the items `scripts/reserved-config.ts` names: labels, classes (P31), countries (P17), claimants (P1336), ISO 3166-2 codes (P300), populations (P1082) and the day dissolved (P576). `scripts/reserved.ts` turns them into the records and stops with every problem listed; `docs/reserved.md` lists the places and the choices.

## The Wikidata facts snapshot

`wikidata-facts-<day>.json` holds these fields grouped by code, with each row's fields named in `columns`:

- for every ISO 3166-1 code: the items holding it and whether each was dissolved; the capital (P36) with its labels
  and coordinates; the best-ranked population (P1082) and area (P2046) with their dates and parts; the coordinates
  (P625); the driving side (P1622); the countries it shares a border with (P47); and its memberships (P463) of the
  bodies in `scripts/groupings-config.ts`, with their start, end and role;
- the capitals named by hand in `scripts/facts-config.ts`, with their labels and coordinates;
- for every ISO 3166-2 code: the capital with its labels, kana name and coordinates, the best-ranked population and
  area, and the coordinates.

It also needs the land outlines of `@johnmorrisdotca/chizu` (an npm development dependency, pinned to 1.0.2, read
from `node_modules` as CLDR is) to tell a land border from one at sea.

To rebuild, list the pinned IDs with `pnpm --silent data:facts --ids` and pass that JSON list to the same multistream extractor with `--facts`. If the writer reports newly referenced capitals or neighbours, run `pnpm --silent data:facts --ids <file>` to include them in the next extract. The writer records its [dated changes](../docs/wikidata-facts-dump-diff.md), and `pnpm data` applies Kuni's existing fact-selection rules.

統計・地理データの更新でも、ダンプから既存の項目 ID と関連する首都・隣国のデータを抽出し、ダンプの日付と変更された値を比較表に記録します。

## The cities snapshot

`wikidata-cities-<day>.json` (`scripts/fetch-cities.ts`, `pnpm data:cities`) holds one line for each of the items the
cities are made from, and the queries written in it. Wikidata's endpoint stops a query at 60 seconds, so the join over
every item with a population is asked in steps, one query at a time with a pause between, never on a timer:

- the classes of human settlement (Q486972 and everything below it through P279);
- the items with a best-ranked population (P1082) of 15,000 or more and coordinates (P625), in bands of population;
- what each is an instance of (P31), in chunks, keeping those that are a settlement;
- the current capitals (P36) of every item with an ISO 3166-1 (P297) or ISO 3166-2 (P300) code;
- for every kept item, every capital and every Natural Earth place that names a Wikidata item, in chunks: the English
  and Japanese labels, the native name (the label in the country's official language, P37 with P424; the native label P1705, which often names a regional language, only where there is none),
  the coordinates, the country's alpha-2 code, the best-ranked populations with their dates (P585) and the ISO 3166-2
  codes (P300) of the item and the places it is in (P131, up to four steps up).

Items whose every settlement class is an area or a part of a city (a metropolitan or urban area, a municipal arrondissement, a ward of Japan, a city district, a neighbourhood, a metropolitan city of Italy, a district of Turkey, Moscow or Taiwan, and the others `AREAS` lists in `scripts/fetch-cities.ts`) are left out of the snapshot, unless they are a capital or Natural Earth names them; Tokyo's special wards are kept.

Each answer is kept in `.cities-cache/` (git-ignored), so a run that stops carries on; `--fresh` empties it. The
User-Agent names the package and its repository, and no person.

`natural-earth-populated-places-5.1.2.json` is Natural Earth's 10m Populated Places (public domain), read from its own
release, cut down to the name, English and Japanese names, point, population, class, country code and Natural Earth's
number; the SHA-256 of the whole file at the address is in `sources.json`. Places it marks "Historic place" are left out.
