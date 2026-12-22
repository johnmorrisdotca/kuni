---
title: 地域グループと廃止コードを使う
section: how-to
order: 6
description: 定義、加盟の日付、過去のコードの記録を保ちます。
---

## 標準のAPIを使う

```ts
import { grouping,membersOf,unknownMembersOf,groupingsOf } from "@johnmorrisdotca/kuni/groupings";
import { withdrawn } from "@johnmorrisdotca/kuni/withdrawn";
console.log(grouping("eu")?.asOf,membersOf("eu",{on:"2015-06-30"})?.includes("GB"),groupingsOf("JP").length);
console.log(membersOf("brics",{on:"2015-01-01"})?.includes("EG"),unknownMembersOf("brics",{on:"2015-01-01"}));
console.log(withdrawn("SU").map(record=>record.code));
```

地域グループには、種類、定義、資料とライセンス、asOfの日付があります。非公式の地域は説明した定義に従い、全世界で同じ加盟の一覧ではありません。国際的な枠組みの日付の検索は記録した期間を使い、開始の日付が不明な加盟国は、指定した日の加盟国には数えません。`membersOf(id, { on })`は除外し、`unknownMembersOf(id, { on })`が一覧にするので、「いつでも加盟していた」と誤って読まれません。公式ページが年だけを示す場合は、`since`と`until`に年（`"1975"`）を入れます。加盟の年はその年の最終日（12月31日）から数え、脱退の年はその年の初日の前日までを加盟とし、その年の中の日は不明です。そのため`membersOf`は加盟していなかった国を含めず、`unknownMembersOf`が加盟していたかもしれない国を挙げます。国と行政区画の地域グループでは、コードの形が異なります。

## 過去のコードを保つ

廃止コードは、1つが複数の過去の記録を示すことがあるため、一覧を返します。ISO 3166-3、使っていた期間、後継を保ち、推測した現在の国に置き換えません。IOCは現在の国の任意の項目で、ISOのalpha-2とは別です。元の[地域グループ](../../groupings.md)と[廃止コード](../../withdrawn.md)を読めます。

## フランコフォニー国際機関の加盟情報を読む

`membersOf("francophonie")` は、Kuni に国コードがある正加盟国・地域を返します。`grouping("francophonie")?.others` では、準加盟とオブザーバーの区分を確認できます。ニューカレドニアは準加盟、フランス領ポリネシアはオブザーバーです。独自の国コードがなく、OIF が個別に掲載している8つの政府は注記に記載しています。過去の日付を指定した場合は、正加盟の期間を参照します。

```ts
import { grouping, membersOf } from "@johnmorrisdotca/kuni/groupings";
console.log(grouping("francophonie")?.others?.find(({ code }) => code === "NC")?.status); // "associate"
console.log(membersOf("francophonie", { on: "2025-08-27" })?.includes("BF")); // true
console.log(membersOf("francophonie", { on: "2025-08-28" })?.includes("BF")); // false
```
