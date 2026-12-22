---
title: データとライセンス
section: explanation
order: 36
description: 各データの出どころとライセンスです。
---

## データとライセンス

| データ | 出どころ | ライセンス |
| --- | --- | --- |
| 国名、短い形と別の形、コード、通貨、大陸（国連 M49）、地域区分 | Unicode CLDR 48.2 (`cldr-core`, `cldr-localenames-full`) | Unicode-3.0 |
| 行政区画のコード、名前、階層、親 | Unicode CLDR 48.2 (`common/subdivisions`, validity and containment) | Unicode-3.0 |
| CLDR にない日本語の名前、都道府県の読み、国番号、場所の種類 | Wikidata（2026-10-09 の時点のもの） | CC0 |
| 自国の言語での名前、首都、言語 | countries-list 3.4.1 | MIT |
| タイムゾーンと国別ドメイン | IANA tzdb 2026e `zone.tab`, IANA's TLD list | パブリックドメイン。事実の一覧 |
| 人口（2025年の1年分。争いのある4件と足りない分は Wikidata のまま） | 世界銀行の World Development Indicators、SP.POP.TOTL（2026-11-23 に取得） | CC BY 4.0 |
| 首都の日本語名、座標、面積、車が走る側、国境、州都・県庁所在地と行政区画の数値、国際的な枠組みへの加盟日 | Wikidata の 2026-11-17 のダンプ（`data-sources/wikidata-facts-2026-11-17.json`） | CC0 |
| 陸の国境の確認 | Natural Earth 5.1.2 の admin-0（1:50m。いちばん小さい国は1:10m）を Chizu 2.3.0 が描いたもの（ビルド時だけの開発用依存で、パッケージの依存ではありません） | パブリックドメイン（Natural Earth）、MIT（Chizu） |
| 週の始まりの曜日、単位系、紙の大きさ、時刻の表し方、国連 M49、国連の加盟国 | Unicode CLDR 48.2 (`cldr-core`) | Unicode-3.0 |
| 国際的な枠組みの加盟国、非公式の地域、国の中の地域 | 各機関の一覧をもとに、このパッケージのために書いたもの（読んだ日付付き。`scripts/groupings-config.ts`） | MIT。事実の一覧 |
| IOC のコードと、廃止された国の名前 | Wikidata（2026-10-10 の時点のもの。`data-sources/wikidata-codes-2026-10-10.json`） | CC0 |
| 国の一覧にない地域（ISO 3166-1 の外） | IANA の Language Subtag Registry、Unicode CLDR 48.2、Wikidata（2026-11-17）、country-flag-icons 1.6.20 | 事実の一覧、Unicode-3.0、CC0、MIT |
| 都市：名前、座標、日付付きの人口、国、行政区画、首都かどうか | Wikidata（2026-11-11 の時点のもの。`data-sources/wikidata-cities-2026-11-11.json`） | CC0 |
| 都市：Wikidata にない日本語名、人口、位置、首都の区分、Wikidata に項目がない場所 | Natural Earth 5.1.2 の 10m Populated Places（Natural Earth の公開版。`data-sources/natural-earth-populated-places-5.1.2.json`） | パブリックドメイン |
| 都市のタイムゾーン | IANA の tzdb 2026e の `zone.tab` と、`/zones` と同じ Wikidata の行政区画のタイムゾーン（Natural Earth の TIMEZONE の列は使いません） | パブリックドメイン、CC0 |
| 都市の標高 | Wikidata（2026-11-13 の時点のもの。`data-sources/wikidata-city-elevations-2026-11-13.json`） | CC0 |
| 廃止された国のコード、年、後継 | ISO 3166-3 の公開されている一覧を一度書き写したもの（`scripts/withdrawn-config.ts`） | 事実の一覧 |
| 別名、いくつかの読み、直した日本語の行政区画の名前56件 | このパッケージのために書いたもの | MIT |

[NOTICE.md](../../../NOTICE.md) には Unicode のライセンスの全文と、変更した内容があります。[data-sources/README.md](../../../data-sources/README.md) には、すべての入力データの出どころと更新の方法があります。ODbL、CC BY-SA、GPL のものは使っていないので、データはこれらの表示を付けて MIT で配布しています。
