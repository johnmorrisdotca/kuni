---
title: エントリーポイント
section: explanation
order: 31
description: すべての import 先と、その内容と大きさです。
---

## エントリーポイント

| エントリー | 内容 | 大きさ（圧縮して gzip） |
| --- | --- | --- |
| `@johnmorrisdotca/kuni` | 250の国と国の検索 | 23.7 kB min+gzip |
| `@johnmorrisdotca/kuni/element` | `KuniCard`, `defineCard`, `KUNI_CARD_FIELDS`, `KUNI_CARD_OPTION_KEYS`, `readCardColors`; `KuniCardOptions` | 315.2 kB min+gzip |
| `@johnmorrisdotca/kuni/element/define` | タグを登録し、要素の API も公開します | 315.2 kB min+gzip |
| `@johnmorrisdotca/kuni/picker` | `KuniPicker`, `definePicker`, `KUNI_PICKER_FIELDS`; `KuniPickerValue`, `KuniPickerDetail` | 30.6 kB min+gzip at first |
| `@johnmorrisdotca/kuni/picker/define` | タグを登録し、入力欄の API も公開します | 30.6 kB min+gzip at first |
| `@johnmorrisdotca/kuni/codes` | 250のコードと `isCountryCode` だけ | 0.6 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivisions/<code>` | 1つの国の行政区画（全階層。`/subdivisions/jp`、`/subdivisions/us` のように小文字） | 0.5〜5.1 kB。日本は1.6 kB |
| `@johnmorrisdotca/kuni/load` | `loadSubdivisions(code)`。国ごとに1つの動的な import | 107.6 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivisions` | 5,050の行政区画すべてと、その検索 | 90.8 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-reforms` | `subdivisionReforms`：再編の日付付きの記録（今のコードに対するもの） | 1.4 kB min+gzip |
| `@johnmorrisdotca/kuni/facts` | すべての国の人口、面積、座標、国境、車が走る側、習慣 | 10.5 kB min+gzip |
| `@johnmorrisdotca/kuni/trivia` | `trivia(code)`：国ができた時期、公用語、最大の都市 | 7.5 kB min+gzip |
| `@johnmorrisdotca/kuni/zones` | 行政区画の IANA タイムゾーンと、国の中のある地点のタイムゾーン | 26.9 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-facts` | `loadSubdivisionFacts(code)`。国ごとに1つの動的な import | 171.1 kB min+gzip |
| `@johnmorrisdotca/kuni/subdivision-facts/<code>` | 1つの国の行政区画のデータ（`/subdivision-facts/jp`） | 0.4〜7.5 kB。日本は2.4 kB |
| `@johnmorrisdotca/kuni/groupings` | 108の地域グループと、その検索 | 17.9 kB min+gzip |
| `@johnmorrisdotca/kuni/withdrawn` | 31の廃止された国（ISO 3166-3）と `withdrawn(code)` | 2.2 kB min+gzip |
| `@johnmorrisdotca/kuni/capitals` | `capitalsOf(code)`：首都が複数ある国の首都と、それぞれの役割 | 1.0 kB min+gzip |
| `@johnmorrisdotca/kuni/reserved` | ISO 3166-1 の外の14の場所（予約コード、利用者が割り当てるコード、事実上の独立国）と `reservedPlace(code)` | 1.6 kB min+gzip |
| `@johnmorrisdotca/kuni/cities` | `citySet`、`loadCities(...tiers)`、`citiesOf(code)`、`cityById(id)`：検索の機能だけで、都市は含みません | 圧縮して gzip で9.4 kB（ドキュメントサイトの数字は、必要なときに読み込む全区分を数えています） |
| `@johnmorrisdotca/kuni/names/<language>` | ほかの言語の国名（CLDR）：フランス語、スペイン語、ドイツ語、中国語の簡体字と繁体字、韓国語、ポルトガル語、アラビア語、ロシア語（`/names/fr`、`/names/zh-Hans`） | gzip で各3.8〜4.5 kB |
| `@johnmorrisdotca/kuni/subdivision-names/<language>` | フランス語、スペイン語、ドイツ語、中国語の簡体字と繁体字、韓国語の行政区画の名前（CLDR と Wikidata。名前ごとに出どころ付き。`/subdivision-names/es`） | gzip で各33〜46 kB（docs/bundle-size.json） |
| `@johnmorrisdotca/kuni/places` | 場所を選ぶ部品のための `continents()`、`countriesOf(continent)`、`searchPlaces(text, { lang, limit, match, kinds, tag })`、`placeFacets`、`cityNamesOf(code)` | 73.9 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/capitals` | 国や行政区画のすべての首都 | 188.2 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/1m` | 人口100万人以上の都市（首都を含みます） | 34.4 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/100k` | 人口10万人以上100万人未満の都市（首都を含みます） | 210.4 kB min+gzip |
| `@johnmorrisdotca/kuni/cities/<code>` | 1つの国の都市の全区分（`/cities/jp`） | gzip で2.9〜154 kB（最大は中国、次がアメリカの123 kB）。日本は37 kB |
