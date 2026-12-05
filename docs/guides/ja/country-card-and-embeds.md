---
title: 国のカードと埋め込みを使う
section: how-to
order: 7
description: 型付きのデータの選択と、任意の旗・地図の素材を区別します。
---

## 標準のカードを表示する

```ts no-run
import { KuniCard,defineCard } from "@johnmorrisdotca/kuni/element";
defineCard();
const card=new KuniCard();
card.setAttribute("code","JP");
card.options={colors:{"JP-13":"#2f5d4a"},capital:false};
document.body.append(card);
console.log(card.getAttribute("code"));
```

任意の要素は、説明したコード、言語、テーマ、大きさ、表示項目を属性で保ちます。国のデータに任意のHataの旗とChizuの地図を組み合わせます。基本のデータの検索は外部のサービスを使いませんが、カードの既定のSVGの読み込みは素材を取得します。表示側はoptionsで旗・地図の読み込みを渡せます。行政区画の完全なコードと、国のコードを区別します。

## 描画の設定を保つ

`theme="light"` でライト、`theme="dark"` でダーク、`theme="auto"` で端末の配色設定に合わせます。地図の地域ごとの色は `colors` で指定します。

場所ごとのcolorsと首都の印の選択を、地図の読み込みに渡します。首都の文章の項目は別です。作成画面で選択を確認し、要素、モジュール、フレームワーク、iframeのコードをコピーできます。コードは、共通の埋め込みパネルに出ます。カードをページに入れる方法ごとのタブ（カスタム要素、iframe、ESモジュール、React 19、Vue、Svelte、Angular、HTML、iframe URL）、「コードをコピー」、選んだ設定で埋め込みページを開くリンク、このガイド、国名とデータのクレジットがあります。コードに入るのは初期値と異なる選択だけで、「このカードへのリンクをコピー」と「最初からやり直す」は「コードをコピー」の隣にあり、選んだタブはアドレスに残ります。フレームは設定を確認し、保存機能を使わず、標準の読み込みやエラーを伝えます。元の[埋め込みの説明](../../embeds.md)で、すべての属性やコールバック、例を読めます。
