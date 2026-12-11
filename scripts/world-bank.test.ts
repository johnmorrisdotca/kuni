import { describe, expect, it } from "vitest";

import { parseWorldBank } from "./world-bank.ts";

const population = (code: string, value: number | null, country = code) => ({
  countryiso3code: code,
  country: { value: country },
  indicator: { id: "SP.POP.TOTL" },
  date: "2025",
  value,
});

describe("World Bank population parser", () => {
  it("keeps zero, tracks missing figures and records unkeyed aggregates separately", () => {
    const rows = [population("JPN", 123), population("TUV", 0), population("CAN", null), population("", 456, "World")];
    const parsed = parseWorldBank(JSON.stringify([{ total: rows.length, pages: 1 }, rows]), 2025);

    expect(parsed.year).toBe(2025);
    expect([...parsed.byIso3]).toEqual([["JPN", 123], ["TUV", 0]]);
    expect(parsed.empty).toEqual(["CAN"]);
    expect(parsed.unkeyed).toEqual(["World"]);
  });

  it.each([
    { meta: { pages: 2, total: 1 }, rows: [population("JPN", 123)], message: /2 pages/ },
    { meta: { pages: 1, total: 2 }, rows: [population("JPN", 123)], message: /says 2 rows and has 1/ },
    { meta: { pages: 1, total: 1 }, rows: [{ ...population("JPN", 123), date: "2024" }], message: /2024, not 2025/ },
    { meta: { pages: 1, total: 1 }, rows: [{ ...population("JPN", 123), indicator: { id: "AG.LND.TOTL.K2" } }], message: /indicator AG\.LND\.TOTL\.K2/ },
    { meta: { pages: 1, total: 2 }, rows: [population("JPN", null), population("JPN", 123)], message: /JPN twice/ },
    { meta: { pages: 1, total: 2 }, rows: [population("CAN", 123), population("CAN", null)], message: /CAN twice/ },
  ])("rejects invalid source data ($message)", ({ meta, rows, message }) => {
    expect(() => parseWorldBank(JSON.stringify([meta, rows]), 2025)).toThrow(message);
  });
});
