<p align="center"><a href="https://johnmorrisdotca.github.io/kuni/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/thumbnail-dark.png"><img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/thumbnail.png" alt="Kuni: the outlines of Japan, Canada, Italy and Brazil with their capitals marked, their ISO codes and their names in English and Japanese." width="1200"></picture></a></p>

<h1 align="center">Kuni <sub>国</sub> — Countries, states and provinces</h1>

<p align="center"><strong>Kuni 国: every country and its states, provinces and prefectures, with ISO 3166 codes and names in English and Japanese.</strong><br>
A typed, zero-dependency dataset from Unicode CLDR and Wikidata, loaded one country at a time, for JavaScript and TypeScript. Look up a country or a region by code or by what somebody typed, in either language, and load only the countries you need.</p>

<p align="center" lang="ja">世界の国と、州・県・省などの行政区画を、ISO 3166のコードと英語・日本語の名前で収めた、依存パッケージのないTypeScriptデータセット。<br>
Unicode CLDR と Wikidata がもとで、1か国ずつ読み込めます。JavaScript と TypeScript で使えます。国や地域は、コードか、入力された言葉（英語でも日本語でも）で調べられ、必要な国だけを読み込めます。</p>

<p align="center">
  <a href="https://github.com/johnmorrisdotca/kuni/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/johnmorrisdotca/kuni/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/@johnmorrisdotca/kuni"><img alt="npm" src="https://img.shields.io/npm/v/@johnmorrisdotca/kuni?color=2f5d4a"></a>
  <a href="./LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2f5d4a"></a>
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-2f5d4a">
  <img alt="TypeScript" src="https://img.shields.io/badge/types-TypeScript-3178c6">
  <a href="https://johnmorrisdotca.github.io/kuni/docs/api/main/index.html"><img alt="23.7 kB minified and gzipped" src="https://img.shields.io/badge/min%2Bgzip-23.7%20kB-2f5d4a"></a>
  <a href="https://www.npmjs.com/package/@johnmorrisdotca/kuni#provenance"><img alt="Published with npm provenance" src="https://img.shields.io/badge/npm-provenance-2f5d4a"></a>
</p>

<p align="center"><a href="https://johnmorrisdotca.github.io/kuni/"><strong>Try it →</strong></a> · <a href="https://johnmorrisdotca.github.io/kuni/docs/">Documentation</a> · <a href="https://johnmorrisdotca.github.io/kuni/docs/guides/getting-started.html">Getting started</a> · <a href="https://johnmorrisdotca.github.io/kuni/api.html">API reference</a></p>

<table align="center">
<tr>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/hero-desk-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/hero-desk-light.webp" alt="The demo on a desk, in English: the header with its language chooser, the Docs and API reference links, five cloth patches and the Help switch, then a row of views (Look up, Country, Compare, All countries, Groupings, Quiz, Form widget, Data quality) and the Look up view's panels. Find a country shows ドイツ typed in and its answer: the German flag, DE, DEU and 276, Germany, ドイツ, Deutschland, Europe, Berlin, +49, EUR, .de, two time zones, and 16 states. Subdivisions of a country shows Japan picked and a table of its prefectures with code, English and Japanese name, from JP-01 Hokkaidō 北海道, and the line 47 subdivisions; the main kind is prefecture. Look up a code begins below with JP-13 typed in." width="600">
</picture>
<br><em>The demo on a desk: a country found by its Japanese name, and Japan's prefectures loaded on demand.<br>机の画面のデモ：日本語の名前で国を見つけ、日本の都道府県を必要なときに読み込んでいます。</em>
</td>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/hero-phone-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/hero-phone-light.webp" alt="The demo on a phone, in Japanese: the header, its language chooser, patches and buttons, then the first panel, 国を探す, with ドイツ typed in below the view choices and the Docs/API navigation" width="190">
</picture>
<br><em>On a phone, in Japanese, in the device's light or dark.<br>スマートフォンの日本語表示。端末のライトとダークに合わせます。</em>
</td>
</tr>
</table>

Kuni is the country list every site ends up keeping for itself, kept once, with what a form, a profile page or a map quiz asks of it: the 250 countries with their ISO 3166-1 codes, and their 5,050 ISO 3166-2 subdivisions (Japan's prefectures, the American states, Canada's provinces and territories, France's regions and departments), all named in English, with Japanese where a source has it. Beside the names, in entries of their own so a page that only names countries does not carry them: each country's capital, population and area with the year each is for, coordinates, land borders, driving side and calendar conventions; each subdivision's capital, population and area; and 108 groupings, from the continents and the EU to Japan's eight regions; and, in a list of its own so no country picker shows them, the 31 countries that were withdrawn from ISO 3166-1 (the Soviet Union, Yugoslavia, Czechoslovakia, East Germany, Zaire) with the codes they held and what came after. The names are Unicode CLDR's, with Wikidata filling the gaps, so they are the same on a server and in a browser, which `Intl.DisplayNames` is not. It looks a country up by what somebody typed (Holland, ＵＳＡ, にほん, 米国) and a region by its code or its name. It works in [the demo](https://johnmorrisdotca.github.io/kuni/) with nothing to install.

Kuni は、どのサイトも結局は自分で持つことになる国の一覧を、一か所にまとめたものです。入力欄、プロフィールのページ、地図クイズで必要になるものも入っています。250の国と ISO 3166-1 のコード、そして5,050の ISO 3166-2 の行政区画（日本の都道府県、アメリカの州、カナダの州と準州、フランスの地域圏と県）があり、すべて英語の名前を持ち、資料にあるものは日本語の名前も持ちます。名前のほかに、次のものが別々のエントリーポイントに入っているので、国の名前だけを出すページは余分なものを読み込みません。各国の首都、人口と面積（それぞれいつの値かを含みます）、座標、陸の国境、車が走る側、暦の習慣。各行政区画の首都、人口、面積。大陸や EU から日本の八地方まで、108の地域グループ。さらに、ISO 3166-1 から廃止された31の国（ソビエト連邦、ユーゴスラビア、チェコスロバキア、東ドイツ、ザイール）と、その当時のコードと後継の国は、国の選択欄に出ないように別の一覧にしています。名前は Unicode CLDR のもので、足りないところは Wikidata で補っています。そのため、`Intl.DisplayNames` と違って、サーバーでもブラウザーでも同じ名前になります。人が入力した言葉（Holland、ＵＳＡ、にほん、米国）から国を探し、コードや名前から地域を探せます。何もインストールせずに[デモ](https://johnmorrisdotca.github.io/kuni/)で試せます。

## In 30 seconds / 30秒で始める

```sh
npm install @johnmorrisdotca/kuni
```

```ts
import { country, countryByName, countryName } from "@johnmorrisdotca/kuni";

countryByName("ドイツ")?.alpha2;          // "DE"; "Germany" and "Deutschland" find it too
countryByName("Holland")?.name.ja;        // "オランダ"
countryName("US", "ja", { short: true }); // "アメリカ"
country("JP")?.callingCode;               // "+81"
```

The figures and the groupings are entries of their own:

国のデータと地域グループは、それぞれ別のエントリーポイントです。

```ts
import { facts } from "@johnmorrisdotca/kuni/facts";
import { membersOf } from "@johnmorrisdotca/kuni/groupings";

facts("JP")?.population;                 // 123366734, for 2025
facts("FR")?.borders;                    // ["AD", "BE", "BR", "CH", "DE", "ES", "IT", "LU", "MC", "SR"]
membersOf("eu", { on: "2019-06-30" });   // the 28, the United Kingdom among them
```

A day answers only for members whose joining day a source gives (`membersOf("brics", { on: "2015-01-01" })` leaves out Egypt, Ethiopia, Iran and the United Arab Emirates); `unknownMembersOf` lists the members whose day is not known (see [Using the data](docs/guides/using-the-data.md)).

日付を指定すると、資料に加盟日がある国だけが答えに入ります（`membersOf("brics", { on: "2015-01-01" })` には、エジプト、エチオピア、イラン、アラブ首長国連邦は入りません）。加盟日が分からない国は `unknownMembersOf` が一覧にします（[データの使い方](docs/guides/ja/using-the-data.md)を見てください）。

One country's subdivisions are an entry of their own, so a page that needs Japan's prefectures carries Japan's and no other:

1つの国の行政区画は、それだけで1つのエントリーポイントです。日本の都道府県が必要なページは、日本の分だけを読み込み、ほかの国の分は読み込みません。

```ts
import prefectures from "@johnmorrisdotca/kuni/subdivisions/jp";

prefectures.length;   // 47
prefectures[12];      // { code: "JP-13", name: { en: "Tokyo", ja: "東京都" }, reading: "とうきょうと", type: "metropolis", ... }
```

Install the scoped name: the unscoped `kuni` on npm is somebody else's package.

スコープ付きの名前でインストールしてください。npm にあるスコープなしの `kuni` は、別の人のパッケージです。

## Who it is for / こんな人のために

- **Forms and profiles** that ask where somebody lives: a country select in either language, a state or prefecture select under it, and a free-text box whose "UK" or "Holland" still resolves to a code.
  **入力欄とプロフィール**：住んでいる場所を聞くフォーム向けです。どちらの言語でも使える国の選択欄、その下の州や都道府県の選択欄、そして「UK」や「Holland」と書いてもコードが分かる自由入力欄を作れます。
- **Sites rendered on a server and hydrated in a browser**, where `Intl.DisplayNames` spells some countries differently in Node and in Chromium and the page does not match itself.
  **サーバーで表示してブラウザーで引き継ぐサイト**：`Intl.DisplayNames` は Node と Chromium で一部の国の表記が違うため、ページの内容が食い違います。
- **Japanese-language pages** that need アメリカ合衆国 and オンタリオ州, the four kinds of Japanese prefecture (都道府県), and prefecture readings in kana.
  **日本語のページ**：アメリカ合衆国やオンタリオ州という名前、4種類の都道府県の区分、かなで書いた都道府県の読みが必要なページ向けです。
- **Maps, quizzes and data pipelines** that join their own figures to a country or a region by its ISO code, or want the capital, the population, the neighbours and the groupings a quiz asks about.
  **地図、クイズ、データ処理**：自分の数値を ISO のコードで国や地域に結び付けたい場合や、クイズで聞く首都、人口、隣の国、地域グループがほしい場合に使えます。
- **Old records**: a table that still says SU, YU, CS, DD or ZR, or an export from before 1993, which `withdrawn(code)` names and points to the countries that came after.
  **古い記録**：今も SU、YU、CS、DD、ZR と書かれた表や、1993年より前に書き出したデータ向けです。`withdrawn(code)` がその国の名前を答え、後継の国を示します。
- **Build scripts** in sister packages (a map that draws any grouping, a site with a page per prefecture) that read plain numbers, stable codes and as-of dates.
  **姉妹パッケージのビルドスクリプト**（どの地域グループでも描く地図や、都道府県ごとのページがあるサイトなど）：そのままの数値、変わらないコード、いつ時点かの日付を読みます。

## Features / 機能

### What's in it / 中身

- Every ISO 3166-1 country and Kosovo, and their ISO 3166-2 subdivisions, with names in English and Japanese.
  ISO 3166-1 のすべての国とコソボ、そして ISO 3166-2 の行政区画を、英語と日本語の名前で収めています。
- Capitals, facts with their dates, cities, groupings, withdrawn countries and kinds of place, each in an entry of its own.
  首都、日付の付いた国のデータ、都市、地域グループ、廃止された国、場所の種類は、それぞれ別のエントリーポイントにあります。
- Typed, frozen and pure, with no dependencies. A value no source gives is `null`, never a guess.
  型があり、凍結され、副作用のない関数で、依存パッケージはありません。どの資料にもない値は `null` で、推測はしません。

Each feature is described in [Features](docs/guides/features.md).

それぞれの機能は[機能](docs/guides/ja/features.md)で説明しています。

[Build a country or subdivision card](https://johnmorrisdotca.github.io/kuni/builder.html). The [embed guide](docs/embeds.md) covers its fields, properties and messages. Cards support per-place `colors` and `capital="off"` for the native Chizu map; capital text stays separate. [Map colours and markers](docs/embeds.md#map-colours-and-markers).

[国や行政区画のカードを作る](https://johnmorrisdotca.github.io/kuni/builder.html)ページがあります。項目、プロパティ、メッセージは[埋め込みのガイド（英語）](docs/embeds.md)にあります。カードは、標準の Chizu の地図に場所ごとの `colors` と `capital="off"` を指定できます。首都の文字は別に扱います。[地図の色とマーカー（英語）](docs/embeds.md#map-colours-and-markers)も見てください。

## Use it in your project / プロジェクトで使う

### Install under another name / 別の名前でインストールする

```sh
npm install countries@npm:@johnmorrisdotca/kuni
```

```ts no-check
import { country } from "countries";
console.log(country("JP")?.name.en);
```

### Install / インストール

```sh
npm install @johnmorrisdotca/kuni
# or: pnpm add @johnmorrisdotca/kuni
# or: yarn add @johnmorrisdotca/kuni
```

It ships ES modules and CommonJS, with types for both and `sideEffects: false`. CommonJS is there because Node scripts and some packages that will read it (an address parser among them) want `require`; the rest of the family is ES modules only.

ES モジュールと CommonJS の両方があり、どちらにも型が付き、`sideEffects: false` です。CommonJS があるのは、Node のスクリプトや、これを読み込む一部のパッケージ（住所の解析ツールなど）が `require` を使うためです。このファミリーのほかのパッケージは ES モジュールだけです。

### The entry points / エントリーポイント

Each kind of data has an entry point of its own, so a page carries only what it imports. [Entry points](docs/guides/entry-points.md) lists every one with what it carries and its size, and [Using the data](docs/guides/using-the-data.md) shows the countries, subdivisions, facts, groupings, withdrawn countries, cities and search by kind of place, with an example of each.

データの種類ごとにエントリーポイントがあるので、ページは読み込んだものだけを持ちます。[エントリーポイント](docs/guides/ja/entry-points.md)には、すべての内容と大きさがあります。[データの使い方](docs/guides/ja/using-the-data.md)では、国、行政区画、国のデータ、地域グループ、廃止された国、都市、場所の種類での検索を、それぞれ例を付けて説明しています。

### In a page, with no bundler / ビルドツールなしでページに入れる

```html
<script type="module">
  import { countryByName } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kuni@1/dist/index.js";
  console.log(countryByName("Holland")?.name.ja);   // オランダ
</script>
```

### A country, state and city picker / 国・州・市の入力欄

`<kuni-picker>` is three linked fields for a form: the country, its states or provinces, and a city that may be typed when it is not listed. If you use `country-state-city` today, [the moving guide](docs/guides/moving-from-country-state-city.md) has every old call beside the new one, and what Kuni does not have.

`<kuni-picker>` は、フォームで使う連動した3つの欄です。国、州や県、市を選びます。一覧にない市も入力できます。`country-state-city` を使っている場合は、[移行ガイド](docs/guides/ja/moving-from-country-state-city.md)を見てください。古い呼び出しと新しい書き方の対応と、Kuni にないものをまとめています。

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kuni@1/dist/picker-define.js"></script>
<form><kuni-picker first="CA US" required></kuni-picker><button>Send</button></form>
```

### A card in a framework / フレームワークでカードを使う

React 19:

React 19 の場合：

```jsx
import "@johnmorrisdotca/kuni/element/define";
export function Japan() { return <kuni-card code="JP" fields="name flag map capital" />; }
```

Configure Vue's template compiler with `isCustomElement: tag => tag.startsWith("kuni-")`:

Vue のテンプレートコンパイラーには `isCustomElement: tag => tag.startsWith("kuni-")` を設定します。

```vue
<script setup>
import "@johnmorrisdotca/kuni/element/define";
</script>
<template><kuni-card code="JP" /></template>
```

```svelte
<script>
  import "@johnmorrisdotca/kuni/element/define";
</script>
<kuni-card code="JP" fields="name codes capital"></kuni-card>
```

The `@johnmorrisdotca/kuni/element` entry exports the class and `defineCard(tag?)`; `@johnmorrisdotca/kuni/element/define` registers the tag. Both are safe to import on a server. The builder also supplies plain HTML, Vue, Svelte, Angular and iframe examples.

`@johnmorrisdotca/kuni/element` のエントリーポイントは、クラスと `defineCard(tag?)` を公開します。`@johnmorrisdotca/kuni/element/define` はタグを登録します。どちらもサーバーで読み込んでも安全です。カードを作るページでは、HTML、Vue、Svelte、Angular、iframe の例も出せます。

## Every way to use it / 使い方のいろいろ

The [demo](https://johnmorrisdotca.github.io/kuni/), the [docs](https://johnmorrisdotca.github.io/kuni/docs/) (English and Japanese) and the [embed page](https://johnmorrisdotca.github.io/kuni/embed/). Each way below is a tested file in [`examples/`](./examples) (`pnpm test:usage`).

[デモ](https://johnmorrisdotca.github.io/kuni/)、[ドキュメント](https://johnmorrisdotca.github.io/kuni/docs/)（英語と日本語）、[埋め込みのページ](https://johnmorrisdotca.github.io/kuni/embed/)があります。下の使い方はどれも、[`examples/`](./examples) にあるテスト済みのファイルです（`pnpm test:usage`）。

Guides: [script tag](./docs/guides/html-and-cdn.md), [Vite and webpack](./docs/guides/bundlers.md), [React, Vue, Svelte, Angular](./docs/guides/frameworks.md), [iframe](./docs/guides/embed-in-an-iframe.md), [TypeScript and Node](./docs/guides/typescript-and-node.md).

ガイド：[script タグ](./docs/guides/ja/html-and-cdn.md)、[Vite と webpack](./docs/guides/ja/bundlers.md)、[React、Vue、Svelte、Angular](./docs/guides/ja/frameworks.md)、[iframe](./docs/guides/ja/embed-in-an-iframe.md)、[TypeScript と Node](./docs/guides/ja/typescript-and-node.md)。

## Examples / 使用例

### A country select, in either language / どちらの言語でも使える国の選択欄

```ts
import { countries } from "@johnmorrisdotca/kuni";

const options = (lang: "en" | "ja") =>
  countries({ order: lang }).map((one) => ({ value: one.alpha2, label: `${one.flag} ${one.name[lang]}` }));
```

### A state or prefecture select that follows it / 国に合わせて変わる州や都道府県の選択欄

```ts
import { loadSubdivisions } from "@johnmorrisdotca/kuni/load";

async function regionOptions(countryCode: string, lang: "en" | "ja") {
  const list = (await loadSubdivisions(countryCode)) ?? [];
  return list.filter((one) => one.level === 1).map((one) => ({ value: one.code, label: one.name[lang] ?? one.name.en }));
}
```

The Japanese name is `null` where no source has one, so the fallback to English is the page's choice, made in the open.

どの資料にも日本語の名前がないときは `null` になります。そこで英語を出すかどうかは、ページ側がはっきり決めます。

### What somebody typed into a free-text country box / 自由入力の国の欄に入力された言葉

```ts
import { countryByName } from "@johnmorrisdotca/kuni";

for (const typed of ["UK", "the Netherlands", "ＵＳＡ", "にほん", "Burma", "Narnia"]) {
  console.log(typed, countryByName(typed)?.alpha2 ?? "(keep their words, no flag)");
}
// UK GB · the Netherlands NL · ＵＳＡ US · にほん JP · Burma MM · Narnia (keep their words, no flag)
```

### A name that is two places / 2つの場所にある名前

```ts
import { subdivisionByName, subdivisionsByName } from "@johnmorrisdotca/kuni/subdivisions";

subdivisionByName("Punjab");                       // null: it is in India and in Pakistan
subdivisionsByName("Punjab").map((one) => one.code); // ["IN-PB", "PK-PB"]
subdivisionByName("Punjab", { country: "PK" })?.code; // "PK-PB"
```

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/find-desk-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/find-desk-light.webp" alt="The find panel showing a country found by its Japanese name and its native codes and fields" width="600">
</picture>
<br><em>The find panel shows a country found by its Japanese name and its native codes and fields.<br>検索の欄は、日本語の名前で見つけた国と、そのコードと項目を表示しています。</em>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/list-desk-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/list-desk-light.webp" alt="The list panel showing Japan’s prefectures loaded as a native subdivision table" width="600">
</picture>
<br><em>The list panel shows Japan’s prefectures loaded as a native subdivision table.<br>一覧の欄は、日本の都道府県を行政区画の表として読み込んで表示しています。</em>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/code-desk-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/code-desk-light.webp" alt="The code panel showing a full subdivision code resolved to its native record" width="600">
</picture>
<br><em>The code panel shows a full subdivision code resolved to its native record.<br>コードの欄は、行政区画の完全なコードから、その記録を表示しています。</em>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/search-desk-dark.webp">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/kuni/main/docs/images/search-desk-light.webp" alt="The search panel showing all countries using the typed calling code, currency or domain" width="600">
</picture>
<br><em>The search panel shows all countries using the typed calling code, currency or domain.<br>検索の欄は、入力した国番号、通貨、ドメインを使うすべての国を表示しています。</em>

### Validate an exact country code / 国コードが正しいか確かめる

```ts
import { isCountryCode } from "@johnmorrisdotca/kuni/codes";
console.log(isCountryCode("JP"),isCountryCode("jp"));
```

### Read a dated country figure / 日付の付いた国の数値を読む

```ts
import { facts,FACTS_READ } from "@johnmorrisdotca/kuni/facts";
const japan=facts("JP");
console.log(FACTS_READ,japan?.population,japan?.populationYear);
```

## API

The [documentation](https://johnmorrisdotca.github.io/kuni/docs/) provides paired guides, local search and checked examples. The [complete country-resource catalogue](docs/guides/country-resources.md) names every existing per-country import, including subdivisions and their facts.

[ドキュメント](https://johnmorrisdotca.github.io/kuni/docs/)には、英語と日本語のガイド、ページ内の検索、確認済みの例があります。[国ごとのデータの一覧（全部）](docs/guides/ja/country-resources.md)には、行政区画とそのデータを含め、国ごとのすべての import 先があります。

The [API guide](docs/guides/api.md) lists the runtime exports of every entry point and the shape of a country, a subdivision, the facts and a grouping. The [API reference](https://johnmorrisdotca.github.io/kuni/api.html) lists every export with its signature.

[API のガイド](docs/guides/ja/api.md)には、すべてのエントリーポイントが公開しているものと、国、行政区画、国のデータ、地域グループの形があります。[API リファレンス](https://johnmorrisdotca.github.io/kuni/api.html)には、公開しているものがすべて、型と一緒に並んでいます。

## Theming / 見た目の設定

The data and lookup entries leave styling to the host page. The optional `<kuni-card>` supports `theme="light"`, `theme="dark"` and `theme="auto"`, plus per-region map colours. [Card and embed guide](./docs/guides/country-card-and-embeds.md).

データと検索のエントリーポイントは、見た目をページ側に任せます。任意で使える `<kuni-card>` は `theme="light"`、`theme="dark"`、`theme="auto"` と、地域ごとの地図の色に対応しています。[カードと埋め込みのガイド](./docs/guides/ja/country-card-and-embeds.md)を見てください。

## Limits / 上限

Not every place has every value. [Limits and coverage](docs/guides/limits.md) counts what is there and what is missing.

すべての場所にすべての値があるわけではありません。[上限と収録範囲](docs/guides/ja/limits.md)に、あるものと足りないものの数をまとめています。

[Disputed places](docs/guides/disputed-places.md) explains why Kuni lists Crimea under Ukraine while Chizu draws it in Russia by default. It compares the codes, UN positions and maps for seven places.

[領有権などが争われている地域](docs/guides/ja/disputed-places.md)では、Kuni がクリミアをウクライナの行政区画に載せ、Chizu が標準の地図でロシアに含めて描く理由を説明します。7つの地域について、コード、国連の立場、地図での表示を比べます。

## Accessibility / アクセシビリティ

The lookup API gives a page names, codes and readings that a screen reader can say and a person can find by typing.

検索の API は、画面読み上げが読める名前、コード、読みをページに渡します。人は入力して探せます。

Every country and nearly every first-level subdivision has a Japanese name, and search accepts kana, full-width letters and words without accents. [Accessibility](docs/guides/accessibility.md) says what is done and what is not yet.

すべての国と、ほぼすべての第1階層の行政区画に日本語の名前があります。検索はかな、全角文字、アクセント記号なしの言葉も受け付けます。できていることと、まだできていないことは[アクセシビリティ](docs/guides/ja/accessibility.md)にあります。

## Browser and runtime support / ブラウザーと実行環境

The package is data and plain functions, so it runs anywhere JavaScript does: any browser with ES2022 and Unicode property escapes in regular expressions, and Node. Building it from source and running its data scripts needs Node 24 or later, which runs TypeScript as it is; CI tests on Node 24 on Linux, macOS and Windows. The demo is played in a real Chromium at a phone's width (with touch) and a desk's, and in WebKit at a phone's width.

このパッケージはデータとふつうの関数なので、JavaScript が動くところならどこでも動きます。ES2022 と、正規表現の Unicode プロパティエスケープに対応したブラウザー、そして Node です。ソースからのビルドとデータ用スクリプトの実行には Node 24 以降が必要です（TypeScript をそのまま実行できます）。CI は Linux、macOS、Windows の Node 24 でテストします。デモは、本物の Chromium でスマートフォンの幅（タッチ操作）と机の画面の幅、WebKit でスマートフォンの幅で動かして確かめています。

## Languages / 言語

Every country is named in English and Japanese. Subdivision and city records include Japanese names where available. The country names, the subdivision names and the kinds of place in Japanese come from Unicode CLDR and Wikidata. A few strings are written for this package: the aliases (米国, 英国, 豪州), the readings of the 53 country names written with kanji and of two prefectures, the Japanese type words the build looks for, and the demo's own words. The subdivision names have been read through by a strong, but not a native, reader of Japanese, who corrected 56 of them. A further 15 names come from Japan's Ministry of Foreign Affairs and its embassies. The sources and four open questions are in [docs/disagreements.md](./docs/disagreements.md). **Japanese: included; not yet reviewed by a native reader. Corrections welcome.** Every line of the demo is listed beside its English in [docs/strings-ja.md](./docs/strings-ja.md), and there is an [issue template](https://github.com/johnmorrisdotca/kuni/issues/new?template=fix-a-translation.md) for fixing a name or a line.

すべての国に英語と日本語の名前があります。行政区画と都市の記録にも、日本語の名前があるものがあります。日本語の国名、行政区画の名前、場所の種類は、Unicode CLDR と Wikidata のものです。一部の言葉は、このパッケージのために書きました。別名（米国、英国、豪州）、漢字で書く53の国名と2つの県の読み、ビルドが探す日本語の種類の言葉、デモの文章です。行政区画の名前は、日本語がよく読める人（母語話者ではありません）が通して読み、56件を直しました。ほかに15件は、日本の外務省と在外公館の表記です。資料と、まだ決まっていない4つの点は[表記の違いの一覧（英語）](docs/disagreements.md)にあります。**日本語：あります。母語話者の確認はまだです。直しを歓迎します。** デモのすべての行は、英語と並べて[日本語の文言の一覧](docs/strings-ja.md)にあります。名前や行を直すための [issue のひな形](https://github.com/johnmorrisdotca/kuni/issues/new?template=fix-a-translation.md)もあります。

## Roadmap / 今後の予定

Not here yet, and each welcome as an [issue](https://github.com/johnmorrisdotca/kuni/issues):

まだないものは次のとおりです。どれも [issue](https://github.com/johnmorrisdotca/kuni/issues) を歓迎します。

- Each subdivision's name in its own language and script (Wikidata P1705).
  各行政区画の、その土地の言語と文字での名前（Wikidata P1705）。
- The remaining Japanese subdivision names, when a source identifies the same administrative unit. [Coverage report](./docs/ja-gaps.md).
  残りの行政区画の日本語の名前（同じ行政区画を指す資料が見つかったとき）。[収録状況のレポート（英語）](./docs/ja-gaps.md)。

[Chizu](https://github.com/johnmorrisdotca/chizu) provides geometry. For SVG flags, pass the same alpha-2 or subdivision code to [Hata](https://johnmorrisdotca.github.io/hata/).

図形は [Chizu](https://github.com/johnmorrisdotca/chizu) が提供します。SVG の旗には、同じ alpha-2 コードや行政区画のコードを [Hata](https://johnmorrisdotca.github.io/hata/) に渡します。

Left out on purpose: geometry (see Chizu above), and any data under a share-alike or GPL licence.

あえて入れていないもの：図形（上の Chizu を見てください）と、改変版にも同じライセンスを求める（share-alike）データや、GPL のデータです。

## Architecture / 設計

The [architecture guide](docs/guides/architecture.md) retains the complete original source tree and explanation of data generation, lazy loading and public boundaries. Each native country resource keeps its existing file and runtime data.

[設計のガイド](docs/guides/ja/architecture.md)では、データの生成、必要なときの読み込み、公開する範囲を説明しています。ソースの構成の全体は[英語のガイド](docs/guides/architecture.md)にあります。国ごとのデータは、今のファイルと実行時のデータのままです。

## Data and licences / データとライセンス

[Data and licences](docs/guides/data-and-licences.md) is a table of every kind of data, where it came from and its licence.

[データとライセンス](docs/guides/ja/data-and-licences.md)は、データの種類ごとの出どころとライセンスの表です。

[NOTICE.md](./NOTICE.md) carries the Unicode licence text and says what was changed, and [data-sources/README.md](./data-sources/README.md) says where every input came from and how to refresh it. Nothing under ODbL, CC BY-SA or the GPL is used, so the dataset is shipped under MIT with those notices.

[NOTICE.md](./NOTICE.md) には Unicode のライセンスの全文と、変更した内容があります。[data-sources/README.md](./data-sources/README.md) には、すべての入力データの出どころと更新の方法があります。ODbL、CC BY-SA、GPL のものは使っていないので、データはこれらの表示を付けて MIT で配布しています。

<a name="the-name"></a>

## The name / 名前

*Kuni* (国) is Japanese for "country": a nation, as in 国境 (*kokkyō*, a border) and 外国 (*gaikoku*, abroad). It is also the old word for a province, the 国 of Japan's former provinces (武蔵国, *Musashi no kuni*), and, in お国はどちらですか, "where are you from?", the place somebody calls home. The one word covers both halves of the data: the countries, and the regions inside them. ([Wiktionary: 国](https://en.wiktionary.org/wiki/国), which gives "country, nation" and "province".)

*くに*（国）は日本語で「国」を意味します。国境（こっきょう）や外国（がいこく）の「国」です。昔の日本の地方の区分を指す言葉でもあり（武蔵国、むさしのくに）、「お国はどちらですか」では出身地を指します。この1語で、データの両方の部分、つまり国と、その中の地域を表せます。（[Wiktionary: 国](https://en.wiktionary.org/wiki/国)には、「country, nation」と「province」の意味があります。）

## Where it comes from, and where it is used / 生まれた理由と、使われている場所

Kuni was written because several sites by the same author each kept their own country list: codes typed out by hand, names from `Intl.DisplayNames` that differed between the server and the browser, a few dozen aliases, and three separate tables of Japan's prefectures. It is the one list they can share.

Kuni は、同じ作者のいくつかのサイトが、それぞれ自分の国の一覧を持っていたことから生まれました。手で打ち込んだコード、サーバーとブラウザーで違う `Intl.DisplayNames` の名前、数十の別名、そして日本の都道府県の表が3つありました。Kuni は、それらが共有できる1つの一覧です。

### Used by / 使っているところ

- **[REST in Pieces](https://github.com/spxis/rest-in-pieces)**, a fake-data REST service, serves Kuni's countries (with their Olympic codes and withdrawn codes), subdivisions and groupings as an API, so a form or a test can fetch real country and region data without installing anything.
  **[REST in Pieces](https://github.com/spxis/rest-in-pieces)** は架空データの REST サービスです。Kuni の国（オリンピックのコードと廃止コードを含みます）、行政区画、地域グループを API として配るので、フォームやテストは何もインストールせずに本物の国と地域のデータを取得できます。

Using Kuni in something else? Open an *Add my project* issue and we will add you.

Kuni をほかで使っていますか。*Add my project* の issue を開いてください。こちらに追加します。

### The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Kuni is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Kuni は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Look-ups / 辞典・データ**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Darekana](https://github.com/johnmorrisdotca/darekana) (誰かな), [demo](https://johnmorrisdotca.github.io/darekana/): Japanese family names looked up.
  日本の名字を調べる。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Games / ゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Drawings / 図とイラスト**

- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Text tools / テキストツール**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Dokokana](https://github.com/johnmorrisdotca/dokokana) (どこかな), [demo](https://johnmorrisdotca.github.io/dokokana/): Japanese name search.
  日本人の名前の検索。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Korasiku](https://github.com/johnmorrisdotca/korasiku) (コラシック), [demo](https://johnmorrisdotca.github.io/korasiku/): many terms found in a text at once.
  文章の中の多くの語をまとめて検索。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Developer tools / 開発ツール**

- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Dotastra](https://github.com/johnmorrisdotca/dotastra) (ドタストラ), [demo](https://johnmorrisdotca.github.io/dotastra/): an alphabet of bars and dots.
  棒と点だけのアルファベットのフォント。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。


**This package is Kuni.** All the demos share one header and footer and link to each other.

**このパッケージは Kuni です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Development / 開発

`pnpm check` runs Biome, strict TypeScript, the build, Vitest with coverage floors, and the package check. `pnpm test:demo` runs Playwright, including screenshots and axe.

`pnpm check` は Biome、TypeScript の厳密な型検査、ビルド、Vitest のカバレッジ下限、パッケージ検査を実行します。`pnpm test:demo` は Playwright で画像比較と axe の検査も実行します。

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm check
pnpm test:demo
pnpm test:usage
pnpm test:package
pnpm site
pnpm docs:site
pnpm docs:check
pnpm size --write
pnpm screenshots:readme
pnpm data
pnpm data:facts
pnpm data:report
pnpm docs:make
```

## Contributing / 貢献

See [CONTRIBUTING.md](./CONTRIBUTING.md); the commands are under [Development](#development--開発), and the rules for the data are in its own section. Please follow the [code of conduct](./CODE_OF_CONDUCT.md). A security concern is for the [security policy](./SECURITY.md), not a public issue.

[CONTRIBUTING.md](./CONTRIBUTING.md) を見てください。コマンドは[開発](#development--開発)にあり、データの決まりは専用の節にあります。[行動規範](./CODE_OF_CONDUCT.md)を守ってください。セキュリティの心配ごとは、公開の issue ではなく[セキュリティの方針](./SECURITY.md)に従ってください。

## Changes / 変更の記録

See [CHANGELOG.md](./CHANGELOG.md) for release notes.

リリースの内容は [CHANGELOG.md](./CHANGELOG.md) にあります。

## Licence / ライセンス

MIT, © John Morris. The data is made from Unicode CLDR (Unicode-3.0), Wikidata (CC0), countries-list (MIT), IANA (public domain) and, for confirming land borders, Natural Earth (public domain), credited with their terms in [NOTICE.md](./NOTICE.md), which ships with the package.

MIT、© John Morris。データは Unicode CLDR（Unicode-3.0）、Wikidata（CC0）、countries-list（MIT）、IANA（パブリックドメイン）から作り、陸の国境の確認には Natural Earth（パブリックドメイン）を使っています。それぞれの条件は、パッケージに入っている [NOTICE.md](./NOTICE.md) に記しています。
