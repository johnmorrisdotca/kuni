---
title: データの使い方
section: how-to
order: 32
description: 国、行政区画、国のデータ、地域グループ、廃止された国、都市、場所の種類での検索の例です。
---

## データの使い方

### 1. 国

```ts
import { countries, country, countryByName, dependenciesOf } from "@johnmorrisdotca/kuni";

country("jp");                      // alpha-2 in either case, "JPN" or "392" too
countryByName("cote d'ivoire");     // Côte d'Ivoire, CI
countries({ order: "ja" });         // in Japanese order, by reading where a name is in kanji
country("DE")?.ioc;                 // "GER", the Olympic committee's code (absent where Wikidata gives none)
countries({ status: "un-member" }).length;             // 193
dependenciesOf("DK").map((one) => one.alpha2);         // ["FO", "GL"]
country("BM")?.sovereign;                              // "GB"
country("EH")?.sovereign;                              // undefined
```

### 2. 1つの国の行政区画

```ts
import states from "@johnmorrisdotca/kuni/subdivisions/us";
// const { SUBDIVISIONS } = require("@johnmorrisdotca/kuni/subdivisions/us");

states.filter((one) => one.type === "state").length;   // 50; DC and the six outlying areas make 57
```

### 3. 必要なときに読み込む

```ts
import { loadSubdivisions } from "@johnmorrisdotca/kuni/load";

const form = { country: "JP" };                          // what a form holds
const regions = await loadSubdivisions(form.country);   // [] for a country with none, null for a code that is not one
```

### 4. サーバーですべての行政区画を使う

```ts
import { subdivision, subdivisionByName, subdivisions, subdivisionTypeLabel } from "@johnmorrisdotca/kuni/subdivisions";

subdivisionByName("オンタリオ州", { country: "CA" })?.code;   // "CA-ON"
subdivisions("FR")?.length;                                  // 26 regions and overseas parts
subdivisions("FR", { level: "all" })?.length;                // 124, with the departments
subdivisionTypeLabel("JP-13", "ja");                         // "都"
```

### 5. 国のデータ

```ts
import { allFacts, distanceKm, facts, FACTS_READ } from "@johnmorrisdotca/kuni/facts";

const japan = facts("JP")!;
japan.population;     // 123366734
japan.populationYear; // 2025, the same year for every country but the ones Wikidata fills in
japan.areaKm2;        // 377973.68
japan.capitalPoint;   // { lat: 35.69, lon: 139.69 }
japan.borders;        // [], an island
japan.drivingSide;    // "left"
japan.weekStart;      // "sun"
Math.round(distanceKm(japan.capitalPoint!, facts("GB")!.capitalPoint!)); // 9558
FACTS_READ;           // "2026-10-09", the day Wikidata was read
```

人口はすべて、世界銀行の総人口（SP.POP.TOTL、CC BY 4.0）の2025年の値なので、国どうしを比べられます（インドは中国より多いです）。`populationSource` で出どころが分かります。コソボ、パレスチナ、台湾、西サハラと、この資料にない国は、Wikidata の値と年のままです。ほかの数値はすべて Wikidata のもので、`FACTS_READ` の日の時点の値です。南極は `population: null`、島は `borders: []` です。足りないものはすべて `docs/facts.md` にあります。

首都が複数ある国がいくつかあります。`capital` は1つの名前のままです。`capitalsOf`（`/capitals` のエントリーポイント）は、各都市とその役割（`official`、`administrative`、`legislative`、`judicial`、`seat` のほか、`political` と `economic`）を、その国の政府や法律のとおりに返します（ページと行は `docs/capitals.md` にあります）。項目がない国は `null` です。

```ts
import { capitalsOf } from "@johnmorrisdotca/kuni/capitals";

capitalsOf("ZA")?.map((one) => `${one.name.en} ${one.role}`); // ["Pretoria administrative", "Cape Town legislative", "Bloemfontein judicial"]
capitalsOf("JP");                                            // null
```

### 6. 行政区画のデータ

```ts
import { loadSubdivisionFacts } from "@johnmorrisdotca/kuni/subdivision-facts";
import prefectures from "@johnmorrisdotca/kuni/subdivision-facts/jp";

prefectures[0].capital;     // { en: "Sapporo", ja: "札幌市", reading: "さっぽろし" }
prefectures[12].population; // 14264798, for 2022
(await loadSubdivisionFacts("US"))?.find((one) => one.code === "US-CA")?.capital?.en; // "Sacramento"
```

### 7. 地域グループ

```ts
import { grouping, groupings, groupingsOf, membersOf, unknownMembersOf } from "@johnmorrisdotca/kuni/groupings";

grouping("eu")?.name.ja;                                  // "欧州連合"
grouping("eu")?.others?.filter((one) => one.status === "candidate").length; // 9
membersOf("eu", { on: "2019-06-30" })?.includes("GB");     // true
membersOf("brics", { on: "2015-01-01" })?.includes("EG");  // false: Egypt joined in 2024
unknownMembersOf("brics", { on: "2015-01-01" });          // ["ID"]: no day is given for Indonesia; not counted as a member
membersOf("g7", { on: "1975-06-01" });                    // []: the page gives 1975 only, so the six are unknown that day
unknownMembersOf("g7", { on: "1975-06-01" });             // ["DE", "FR", "GB", "IT", "JP", "US"]
membersOf("g7", { on: "1975-12-31" })?.includes("DE");    // true: a year counts from its end
groupingsOf("NO", { kind: "membership" }).map((one) => one.id); // ["un", "schengen", "eea", "nato", "oecd", "nordic-council"]
membersOf("jp-kanto");                                    // ["JP-08", ..., "JP-14"]
groupings({ kind: "informal" }).map((one) => one.id);     // ["middle-east", "latin-america", ...]
```

各地域グループには、`definition`、`source`（名前、アドレス、ライセンス）、`asOf` があります。非公式のものは `informal: true` で、定義が分かれる場合は `note` もあります。`docs/groupings.md` では、国際的な枠組みの一覧を Wikidata と照らし合わせ、各地域グループが何に従うかを説明しています。

### 8. 廃止された国

```ts
import { withdrawn, withdrawnCountries } from "@johnmorrisdotca/kuni/withdrawn";

withdrawn("SU")[0].name.en;          // "Soviet Union" (also by "SUHH", "SUN" or "810")
withdrawn("SU")[0].until;            // "1992"
withdrawn("YU")[0].successors;       // ["CS"]: ISO's new code, itself withdrawn (below)
withdrawn("CS").map((one) => one.code); // ["CSXX", "CSHH"]: Serbia and Montenegro, then Czechoslovakia
withdrawn("BY")[0].reusedBy;         // "BY": the Byelorussian SSR's code is Belarus's now
withdrawnCountries().length;         // 31
```

31件は ISO 3166-3 の項目です。コード、年、後継は公開されている一覧のもので、一度書き写し、テストで全体を固定しています。英語と日本語の名前は Wikidata のもの（プロパティ P773）です。後継は ISO が示す新しいコードそのままで、それ自体が廃止されていることもあります。たとえばユーゴスラビアの後継は `CS` で、`withdrawn("CS")` は、まずセルビア・モンテネグロ、次にチェコスロバキアを返します。方法と、確認用の日本語の名前の一覧は [docs/withdrawn.md](../../withdrawn.md) にあります。これらは別の一覧なので、`country("SU")` は `null` のまま、`isCountryCode("SU")` は `false` のままで、`countries()` には入りません。コードで引くと、そのコードを持っていた廃止された国をすべて、新しいものから順に返し、ほかの値には空の一覧を返します。今の国が使っている alpha-2 コード（`BY`、`AI`、`BQ`、`GE`、`SK`）の記録は、`reusedBy` でそれを示します。

### 9. 都市

```ts
import { citySet, citiesOf, cityById } from "@johnmorrisdotca/kuni/cities";
import { countriesOf, searchPlaces } from "@johnmorrisdotca/kuni/places";
import { capitalCities } from "@johnmorrisdotca/kuni/cities/capitals";
import { cities1m } from "@johnmorrisdotca/kuni/cities/1m";

const world = citySet(capitalCities(), cities1m());   // tiers joined; each is its own import
world.byId("Q90")?.name.ja;                           // "パリ"
world.inCountry("JP").length;                         // the Japanese capitals and cities of a million or more
world.nearest({ lat: 48.8566, lon: 2.3522 })?.city.name.en; // "Paris", for a "you are here" marker

const japan = await citiesOf("JP");          // one country's cities, every tier, fetched when asked for
const paris = await cityById("Q90");                  // one city by its id (tiers loaded until it is found)
countriesOf("OC");                                    // the countries of a continent, from the groupings
(await searchPlaces("パリ", { lang: "ja" }))[0].label; // "パリ": English, Japanese or native names, accents and kana folded
```

首都は `capitals` と人口別の区分の両方に入ることがあります。`citySet` は各都市を1件にまとめます。`id` は Wikidata の項目（`"Q90"`）で、Natural Earth にしかない場所は `"ne:<number>"` です。統合された ID は、統合先の都市として解決します。`name.ja` と `name.native` はない場合があります。`name.jaShort` は、地図で都市に付ける短い日本語の名前です（東京都は東京、大阪市は大阪）。正式な `name.ja` もあります。`timeZone` は IANA のタイムゾーンで、ページが日付の整形に渡して現地の時刻を表示します（資料に書かれておらず、zone.tab の最も近い都市や行政区画の選択を使った場合は `timeZoneEstimated` が true です）。`elevation` は海面からの高さ（メートル、整数）で、Wikidata にない場合は省きます。都市の言語は、その国の言語です（`country(city.country).languages`）。そのほかは[都市を使う](./cities.md)にあります。

### 場所の種類で検索する

```ts
import { placeFacets, searchPlaces } from "@johnmorrisdotca/kuni/places";

(await searchPlaces("島国"))[0].tags;                                  // ["country", "island", "island-country"]
(await searchPlaces("", { country: "JP", tag: "prefecture" })).length; // 20, the default limit
(await placeFacets("", { country: "JP", tag: "prefecture" })).total;   // 47
```

すべての国、行政区画、都市、地域グループ、昔の国や地域、国の一覧にない地域に `tags` があります。そのものの種類と、より広い種類です。`TAGS` はその語の一覧で、英語、日本語、フランス語、スペイン語、ドイツ語、中国語の簡体字と繁体字、韓国語、ポルトガル語、アラビア語、ロシア語の名前と検索語があります。`searchPlaces` は、名前とコードの完全一致を先にして、これらの言語のタグの言葉全体でも見つけます。`tag` は指定したタグのどれかを持つ記録を残し、`kinds` は記録の型を選び、`placeFacets` はタグごとの件数を数え、`placeTagsMatching` は言葉がどのタグを指すかを返します。
