---
title: Use groupings and withdrawn codes
section: how-to
order: 6
description: Retain definitions, membership dates and historical code records.
---

## Use the native API

```ts
import { grouping,membersOf,unknownMembersOf,groupingsOf } from "@johnmorrisdotca/kuni/groupings";
import { withdrawn } from "@johnmorrisdotca/kuni/withdrawn";
console.log(grouping("eu")?.asOf,membersOf("eu",{on:"2015-06-30"})?.includes("GB"),groupingsOf("JP").length);
console.log(membersOf("brics",{on:"2015-01-01"})?.includes("EG"),unknownMembersOf("brics",{on:"2015-01-01"}));
console.log(withdrawn("SU").map(record=>record.code));
```

A grouping includes its kind, definition, source/licence and asOf date. Informal regions follow their stated definition, not a universal membership list. Dated international-body lookups use recorded membership periods; a member with no known start date is not counted on a given day: `membersOf(id, { on })` leaves it out, and `unknownMembersOf(id, { on })` lists it, so a gap is visible rather than read as "always a member". Where an official page gives only the year, `since` and `until` hold the year (`"1975"`): a joining year counts from its last day (31 December), a leaving year up to its first day, and the days inside that year are unknown, so `membersOf` never names a member that was not one and `unknownMembersOf` lists the ones that may have been. Country and subdivision groupings use different code shapes.

## Preserve historical codes

Withdrawn-code lookup returns a list because one old code can identify multiple historical records. Keep ISO 3166-3 identifiers, active periods and successors; do not turn an old record into a guessed current country. IOC codes are an optional current-country field, separate from ISO alpha-2. See the original [groupings](../groupings.md) and [withdrawn-code reference](../withdrawn.md).

## Read Francophonie membership

`membersOf("francophonie")` lists full members with Kuni country codes. `grouping("francophonie")?.others` gives associates and observers with their status. That includes New Caledonia as an associate and French Polynesia as an observer. The grouping's note names the eight governments the OIF lists separately that have no country code of their own. The historical periods cover full membership.

```ts
import { grouping, membersOf } from "@johnmorrisdotca/kuni/groupings";
console.log(grouping("francophonie")?.others?.find(({ code }) => code === "NC")?.status); // "associate"
console.log(membersOf("francophonie", { on: "2025-08-27" })?.includes("BF")); // true
console.log(membersOf("francophonie", { on: "2025-08-28" })?.includes("BF")); // false
```
