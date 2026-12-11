import { describe, expect, it } from "vitest";

import { buildSubdivisionFacts, SUBDIVISION_CAPITALS } from "./subdivision-facts.ts";

const pinnedPlaces = Object.keys(SUBDIVISION_CAPITALS).map((code) => ({ code, items: ["Q1"] }));
const pinnedRows = Object.fromEntries(Object.entries(SUBDIVISION_CAPITALS).map(([code, { item }]) => [
  code, [["Q1", "Q2", "Other seat", null, null, null], ["Q1", item, "Pinned seat", null, null, null]],
]));

describe("subdivision facts generation", () => {
  it("keeps one agreed value, prefers the whole area and ignores former items and partial population counts", () => {
    const facts = buildSubdivisionFacts({
      subdivisionCapitals: { ...pinnedRows, "JP-01": [
        ["Q3", "Q7", "Former seat", "旧庁", "きゅうちょう", [1, 2]],
        ["Q4", "Q8", "Seat", "県庁", "けんちょう", [37.12345, 142.45678]],
        ["Q5", "Q8", "Seat", "県庁", "けんちょう", [37.12345, 142.45678]],
      ] },
      subdivisionPopulation: { "JP-01": [["Q4", 100, "2020-01-01", null], ["Q4", 110, "2025-01-01", null], ["Q4", 500, "2026-01-01", "Q9"], ["Q5", 110, "2025-01-01", null]] },
      subdivisionArea: { "JP-01": [["Q4", 100.123, "Q712226", "2022-01-01", "Q16868672"], ["Q4", 90, "Q712226", "2023-01-01", "Q11081619"], ["Q4", 1e9, "Q25343", null, null]] },
      subdivisionPoints: { "JP-01": [["Q4", [37.12345, 142.45678]], ["Q5", [37.12346, 142.45679]]] },
    }, [...pinnedPlaces, { code: "JP-01", items: ["Q4", "Q5"] }]);

    expect(facts.records.get("JP-01")).toEqual({
      code: "JP-01", capitalEn: "Seat", capitalJa: "県庁", capitalReading: "けんちょう", capitalPoint: [37.12, 142.46],
      population: 110, populationYear: 2025, area: 100.12, areaYear: 2022, point: [37.12, 142.46],
    });
    expect(facts.gaps.get("JP-01")).toEqual({ capital: null, population: null, area: null, point: null });
    expect(facts.records.get("JP-13")?.capitalEn).toBe("Pinned seat");
  });

  it("records disagreements, ambiguous capitals, missing facts and missing items separately", () => {
    const facts = buildSubdivisionFacts({
      subdivisionCapitals: { ...pinnedRows, "JP-01": [["Q4", "Q8", "East", null, null, null], ["Q4", "Q9", "West", null, null, null]] },
      subdivisionPopulation: { "JP-01": [["Q4", 100, null, null], ["Q5", 200, null, null]] },
      subdivisionArea: { "JP-01": [["Q4", 100, "Q712226", null, null], ["Q4", 200, "Q712226", null, null]] },
      subdivisionPoints: {},
    }, [...pinnedPlaces, { code: "JP-01", items: ["Q4", "Q5"] }, { code: "JP-02", items: [] }]);

    expect(facts.gaps.get("JP-01")).toEqual({ capital: "two capitals", population: "items disagree", area: "items disagree", point: "none" });
    expect(facts.records.get("JP-01")).toMatchObject({ capitalEn: null, population: null, area: null, point: null });
    expect(facts.gaps.get("JP-02")).toEqual({ capital: "no item", population: "no item", area: "no item", point: "no item" });
  });

  it("stops when a manual capital no longer appears in the source", () => {
    expect(() => buildSubdivisionFacts({ subdivisionCapitals: { "JP-13": [["Q1", "Q2", "Other seat", null, null, null]] } }, [{ code: "JP-13", items: ["Q1"] }]))
      .toThrow(/SUBDIVISION_CAPITALS names .* for JP-13, which Wikidata does not give/);
  });
});
