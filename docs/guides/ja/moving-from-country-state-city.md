---
title: country-state-city からの移行
section: how-to
order: 2
description: 良くなる点と足りない点、貼り付けて使える入力欄、古い呼び出しと新しい書き方の対応表、保存済みの値を引き継ぐ方法。
---

Kuni にも国・州・市の3つの一覧があります。小さいファイルに分かれていて、必要なときに読み込みます。ライセンスは MIT です。そのまま使える入力欄もあります。ただし、すべての町が入っているわけではありません。

| | country-state-city 3.2.1 | Kuni |
| --- | --- | --- |
| 国 | 250 | 250 |
| 州・県など | 4,963 | ISO 3166-2 のコード 5,050（そのうち第一級は 3,594） |
| 市と町 | 148,038 | 30,482（首都と、人口約1万5千人以上の町） |
| 3つの欄のダウンロード量（カナダ） | 2,283 kB | 55 kB |
| 国と州の日本語名 | なし | あり（出典にある場合） |
| データの読み込み | import のとき。同期 | 必要なとき。`await` を使う |
| ライセンス | GPL-3.0 | MIT（データの出典は [NOTICE](../../../NOTICE.md)） |
| 最新の公開 | 2023年9月 | [変更履歴](../../../CHANGELOG.md)を見てください |

## 足りないもの

- **小さい町や村。** Kuni にあるのは、首都と人口約1万5千人以上の町です。オンタリオ州の場合、古いパッケージは239件、Kuni は69件です。入力欄は一覧にない名前も受け付けますが、正しいかどうかは確かめられません。
- **一部の古い区分。** 古いパッケージの州コード 4,963 件のうち 444 件は、今の ISO 3166-2 で対応するコードが、Kuni では見つかりません。多いのは北マケドニア、ラトビア、アルバニア、イギリス、ギリシャです。
- **州が分からない市があります。** 州のある国の市 30,359 件のうち、1,254 件は州が入っていません。
- **時差のデータ。** Kuni にあるのは IANA のタイムゾーン名です。時差は、下のように `Intl` で調べます。
- 郵便番号と州の旗は、どちらのパッケージにもありません。

村を一覧から選んでもらいたい場合、町があるかどうかを確かめたい場合、保存したデータが古い区分に依存している場合、または、ファイルの大きさが問題にならないサーバーで市の一覧を同期で使いたい場合は、country-state-city を使い続けてください。

## 入力欄

次の内容を HTML ファイルとして保存するか、script とタグをページに貼り付けます。このアドレスは、この入力欄を含むバージョンの Kuni が公開されると使えるようになります。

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

フォームは `country`（`CA`）、`state`（`CA-ON`）、`city`（名前）を送信します。`change` には同じ値に加えて名前が入ります。一覧にある市なら、その id も入ります。React、Vue、Svelte、Angular は[フレームワークのガイド](frameworks.md#国州市の入力欄)を見てください。

| 属性 | 働き |
| --- | --- |
| `country`、`state`、`city` | 最初に入れておく保存済みの値。`reset` でこの値に戻ります |
| `first="CA US"` | 一覧の上に出す国 |
| `countries="CA US JP"` | これらの国だけを選べます |
| `fields="country state"` | 表示する欄：`country`、`state`、`city` |
| `required`、`disabled` | ほかのフォーム部品と同じです |
| `lang="ja"`、`theme="dark"` | 言語（`en`、`ja`）と色（`light`、`dark`、`auto`） |
| `country-field`、`state-field`、`city-field` | フォームが送信するときの名前 |
| `city-id-field` | この名前で市の id も送信します |

見た目は `::part(label)`、`::part(select)`、`::part(input)`、`::part(hint)` と、CSS のカスタムプロパティ `--kuni-picker-columns`、`--kuni-picker-gap`、`--kuni-picker-height`、`--kuni-picker-radius`、`--kuni-picker-border`、`--kuni-picker-background`、`--kuni-picker-color`、`--kuni-picker-accent`、`--kuni-picker-font` で変えられます。

州の欄に出るのは第一級の区分だけです。そのため、イギリスはイングランド、北アイルランド、スコットランド、ウェールズになります。フランスは県ではなく地域圏です。保存したコードがその下の区分（郡など）の場合は、そのまま残して表示します。

## 関数の対応表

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

古いパッケージの `getStateByCode` は非推奨です。新しい書き方をまとめて実行すると次のようになります。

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

項目の名前も変わります。

| 旧 | 新 |
| --- | --- |
| `isoCode`（国） | `alpha2` |
| `isoCode`（州） | `code`（`CA-ON`）か `shortCode`（`ON`） |
| `name` | `name.en`、`name.ja` |
| `phonecode`（`"1"`） | `callingCode`（`"+1"`） |
| `currency`（`"CAD"`） | `currency`（`["CAD"]`） |
| `latitude`、`longitude`（文字列） | 国は `facts(code).point`、州は `loadSubdivisionFacts`、市は `lat` と `lon`（数値） |
| `timezones` | `zones`（IANA の名前） |
| `countryCode`、`stateCode`（市） | `country`、`subdivision`（`CA-ON`） |

`GMT-05:00` のような時差が必要なときは、次のようにします。

```ts
const offset = new Intl.DateTimeFormat("en", { timeZone: "America/Toronto", timeZoneName: "longOffset" }).formatToParts(new Date(Date.UTC(2026, 0, 1))).find((part) => part.type === "timeZoneName")?.value;
console.log(offset); // "GMT-05:00"
```

## コードと保存済みの値

国コードは同じです。州コードは違います。古いパッケージは `ON`、Kuni は `CA-ON` です。国コードとハイフンを足すだけでは足りません。同じコードが別の場所を指すことがあるからです。たとえばイランとアルジェリアでは、同じ番号が2つの一覧で別の州を指します。

コードだけでなく名前も使って変換してください。コードしか保存していない場合は、古いパッケージを削除する前に `State.getStateByCodeAndCountry` で名前を取り出してください。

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

まずデータのコピーで試してください。古いパッケージの州 4,963 件すべてで試すと、コードと名前の両方が合ったもの（`both`）が 2,167 件、名前を見て別のコードにしたもの（`name`）が 57 件でした。コードだけが合ったもの（`code`）は 2,295 件で、その多くは2つのパッケージで名前の書き方が違うものです。対応がないもの（`null`）は 444 件でした。`name` と `null` の行はすべて確認し、`code` の行は一部を抜き出して確認してください。保存した市の名前はそのまま使えます。

## 数字の測り方

2026年12月24日に、Node 26.15.1 と esbuild 0.28.2 で測りました。対象は npm の country-state-city 3.2.1 と、この日にビルドした Kuni です。それぞれの入口のファイルを `esbuild --bundle --minify --format=esm --splitting` でまとめ、ファイルごとに gzip のレベル9で圧縮しました。1 kB は 1,000 バイトです。件数は、公開されている関数が返した一覧の長さです。

| ダウンロード量（gzip） | country-state-city | Kuni の入力欄 |
| --- | --- | --- |
| 何も選んでいないとき（国の一覧） | 13 kB（`Country` だけ） | 31 kB |
| 国と州の一覧（カナダ） | 129 kB | 32 kB |
| 3つの欄すべて（カナダ） | 2,283 kB | 55 kB |
| 3つの欄すべて（アメリカ） | 2,283 kB | 163 kB |

国の一覧だけが必要なら、古いパッケージのほうが小さくなります。`City` を import すると、すべての国のすべての市が読み込まれます。国ごとのファイルはありません。

import してから最初の一覧（国、カナダの州と市）が出るまでの時間も測りました。手元のファイルを読み込む処理を、そのつど新しい Node のプロセスで9回実行しました。その中央値は、country-state-city が 224 ms、Kuni が 16 ms です。通信の時間は含みません。測定中は、パソコンでほかの処理も動いていました。
