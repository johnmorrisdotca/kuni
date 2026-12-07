import { describe, expect, it } from "vitest";

import { codeIds, rebuildCodes } from "../scripts/fetch-wikidata-codes.ts";
import type { DumpEntity, Snak, Statement } from "../scripts/dump-claims.ts";

const value = (type: string, value: unknown): Snak => ({ snaktype: "value", datavalue: { type, value } });
const text = (text: string): Snak => value("string", text);
const time = (time: string): Snak => value("time", { time });
const item = (id: string): Snak => value("wikibase-entityid", { id });
const claim = (mainsnak: Snak, rank = "normal", qualifiers?: Statement["qualifiers"]): Statement => ({ mainsnak, rank, qualifiers });

const names = { countries: { AA: [{ id: "Q1" }], BB: [{ id: "Q2" }] } };
const before = {
  ioc: { AA: ["OLD"], BB: ["BBB"] },
  withdrawn: {
    AABB: [{ id: "Q1", en: "Old name", ja: null, began: [], ended: [], codes: [], successors: [["Q2", "BB"] as [string, string]] }],
  },
};

describe("Wikidata code snapshots rebuilt from the bulk dump", () => {
  it("keeps the same IDs, uses ranked IOC values, and expands former codes and successors", () => {
    const entities: Record<string, DumpEntity> = {
      Q1: {
        id: "Q1",
        labels: { en: { value: "New name" }, ja: { value: "旧国" } },
        claims: {
          P297: [claim(text("AA"), "normal", { P580: [time("+1974-00-00T00:00:00Z")], P582: [time("+1984-10-12T00:00:00Z")] })],
          P298: [claim(text("AAA"), "deprecated")],
          P299: [claim(value("quantity", { amount: "+123", unit: "1" }))],
          P984: [claim(text("OLD")), claim(text("NEW"), "preferred"), claim(text("OFF"), "deprecated")],
          P773: [claim(text("AABB")), claim(text("AACC"), "deprecated")],
          P576: [claim(time("+1984-10-12T00:00:00Z"))],
          P1366: [claim(item("Q2"))],
        },
      },
      Q2: { id: "Q2", claims: { P297: [claim(text("BB")), claim(text("CC"), "preferred")] } },
      Q3: { id: "Q3", claims: { P773: [claim(text("DDEE"))] } },
    };
    expect(codeIds(names, before)).toEqual(["Q1", "Q2"]);
    expect(rebuildCodes(names, before, entities)).toEqual({
      codes: {
        ioc: { AA: ["NEW"] },
        withdrawn: {
          AABB: [{
            id: "Q1",
            en: "New name",
            ja: "旧国",
            began: [],
            ended: ["1984-10-12"],
            codes: [
              ["P297", "AA", "normal", "1974-01-01", "1984-10-12"],
              ["P298", "AAA", "deprecated", null, null],
              ["P299", "123", "normal", null, null],
            ],
            successors: [["Q2", "CC"]],
          }],
        },
      },
      retained: [],
    });
  });

  it("reports pinned values when an entity is missing or cannot confirm the code", () => {
    expect(rebuildCodes(names, before, { Q1: { id: "Q1" } })).toEqual({
      codes: before,
      retained: ["IOC AA", "IOC BB", "AABB Q1"],
    });
  });
});
