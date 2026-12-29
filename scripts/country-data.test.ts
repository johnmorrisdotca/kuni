import { createRequire } from "node:module";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

import { citiesOf } from "../src/cities.ts";
import { CONTINENTS, continentName, countries, subregionName } from "../src/index.ts";
import { allSubdivisions } from "../src/subdivisions.ts";
import { buildFacts, type FactsSnapshot } from "./facts.ts";
import { buildGroupings } from "./groupings.ts";
import { buildReserved, type RegistrySnapshot, type ReservedSnapshot } from "./reserved.ts";
import { readManifest, readSource } from "./sources.ts";
import { buildStatus, type StatusSnapshot } from "./status.ts";
import { buildTrivia, type TriviaSnapshot } from "./trivia.ts";
import { parseWorldBank } from "./world-bank.ts";
import { buildWithdrawn, type CodesSnapshot } from "./withdrawn.ts";

const require = createRequire(import.meta.url);
const manifest = readManifest();
const sourceFile = (prefix: string) => {
  const file = manifest.files.find(({ path }) => path.startsWith(prefix));
  if (!file) throw new Error(`No committed source for ${prefix}`);
  return file;
};
const snapshot = <T>(prefix: string): T => JSON.parse(readSource(manifest, sourceFile(prefix).path).text) as T;
const supplemental = <T>(name: string): T => require(`cldr-core/supplemental/${name}.json`).supplemental[name];
const territories = (lang: "en" | "ja"): Record<string, string> =>
  require(`cldr-localenames-full/main/${lang}/territories.json`).main[lang].localeDisplayNames.territories;

const bankFile = sourceFile("world-bank-sp-pop-totl-").path;
const worldBank = parseWorldBank(readSource(manifest, bankFile).text, Number(/-(\d{4})\.json$/.exec(bankFile)?.[1]));
const sourceCountries = countries();
const territoryContainment = supplemental<Parameters<typeof buildFacts>[0]["cldr"]["territoryContainment"]>("territoryContainment");
const input: Parameters<typeof buildFacts>[0] = {
  snapshot: snapshot<FactsSnapshot>("wikidata-facts-"),
  countries: sourceCountries.map(({ alpha2, alpha3, capital }) => ({ alpha2, alpha3, capital: alpha2 === "GQ" ? "Malabo" : capital?.en ?? null })),
  worldBank,
  cldr: {
    weekData: supplemental("weekData"),
    measurementData: supplemental("measurementData"),
    timeData: supplemental("timeData"),
    territoryContainment,
  },
  chizuCountries: join("node_modules", "@johnmorrisdotca", "chizu", "dist", "data", "countries"),
};

describe("country data generation from the committed sources", () => {
  let built: ReturnType<typeof buildFacts>;

  beforeAll(() => {
    built = buildFacts(input);
  });

  it("uses comparable population years, observes Wikidata exceptions and preserves an intentional gap", () => {
    const records = new Map(built.records.map((record) => [record.alpha2, record]));
    expect(records.get("JP")).toMatchObject({ population: worldBank.byIso3.get("JPN"), populationYear: worldBank.year, populationSource: "World Bank SP.POP.TOTL", capitalJa: "東京" });
    expect(records.get("XK")).toMatchObject({ populationSource: "Wikidata" });
    expect(records.get("AQ")).toMatchObject({ population: null, populationYear: null, populationSource: null });
    expect(records.get("GQ")).toMatchObject({ capitalEn: "Ciudad de la Paz", capitalJa: "シウダ・デ・ラ・パス" });
    expect(records.get("BR")?.borders).toContain("GF");
    expect(records.get("GF")?.borders).toContain("BR");
  });

  it("stops when the source loses a capital named in the generator's decisions", () => {
    const answers = { ...input.snapshot.answers, pinned: { ...input.snapshot.answers.pinned, GQ: [] } };
    expect(() => buildFacts({ ...input, snapshot: { answers } })).toThrow(/GQ: the pinned capital .* is not in the snapshot/);
  });

  it("uses the chosen entity and preserves the status of observer states, territories and associated states", () => {
    const { records, doc } = buildStatus({
      snapshot: snapshot<StatusSnapshot>("wikidata-status-"),
      countries: sourceCountries.map(({ alpha2, name }) => ({ alpha2, en: name.en })),
      itemOf: built.itemOf,
      unMembers: new Set(territoryContainment.UN._contains),
      populationOf: new Map(built.records.map(({ alpha2, population }) => [alpha2, population])),
    });
    const byCode = new Map(records.map((record) => [record.alpha2, record]));
    expect(byCode.get("VA")).toMatchObject({ status: "un-observer", sovereign: null });
    expect(byCode.get("HK")).toMatchObject({ status: "special-region", sovereign: "CN" });
    expect(byCode.get("CK")).toMatchObject({ status: "territory", sovereign: "NZ", type: { en: "in free association with New Zealand", ja: "ニュージーランドとの自由連合" } });
    expect(byCode.get("AQ")).toMatchObject({ status: "uninhabited", sovereign: null, type: null });
    expect(byCode.get("BQ")).toMatchObject({
      status: "territory",
      sovereign: "NL",
      type: { en: "three special municipalities of the Netherlands", ja: "オランダの3つの特別自治体" },
    });
    for (const code of ["EH", "TW", "XK"]) {
      expect(byCode.get(code)).toMatchObject({ status: "disputed", sovereign: null });
    }
    const report = doc.join("\n");
    expect(report).toMatch(/\*\*EH\*\*.*Morocco and the Sahrawi Arab Democratic Republic/);
    expect(report).toMatch(/\*\*TW\*\*.*limited recognition.*People's Republic of China/);
    expect(report).toMatch(/\*\*XK\*\*.*limited recognition.*Kosovo and Metohija/);
  });

  it("builds dated full memberships, keeps associates separate and rejects unknown subdivision members", () => {
    const territoriesJa = { ...territories("ja"), "003": continentName("NA", "ja")!, "021": subregionName("021", "ja")! };
    const { memberships } = input.snapshot.answers as FactsSnapshot["answers"] & { memberships: Record<string, unknown[][]> };
    const groupingsInput: Parameters<typeof buildGroupings>[0] = {
      countries: sourceCountries.map(({ alpha2, continent, name }) => ({ alpha2, continent, en: name.en, ja: name.ja })),
      subdivisionCodes: new Set(allSubdivisions().map(({ code }) => code)),
      territoriesEn: territories("en"),
      territoriesJa,
      containment: territoryContainment,
      continentNames: Object.fromEntries(CONTINENTS.map((code) => [code, [continentName(code)!, continentName(code, "ja")!]])),
      memberships,
      cldrVersion: require("cldr-localenames-full/package.json").version,
      snapshotRead: sourceFile("wikidata-facts-").read,
    };
    const { records } = buildGroupings(groupingsInput);
    const opec = records.find(({ id }) => id === "opec");
    expect(opec?.members).not.toContain("AE");
    expect(opec?.periods).toContainEqual(["AE", "1967-03-01", "2026-05-01"]);
    const francophonie = records.find(({ id }) => id === "francophonie");
    expect(francophonie?.others).toContainEqual(["AE", "associate"]);
    expect(francophonie?.periods).toContainEqual(["GH", "2024-10-05", null]);

    const withoutTokyo = new Set(groupingsInput.subdivisionCodes);
    withoutTokyo.delete("JP-13");
    expect(() => buildGroupings({ ...groupingsInput, subdivisionCodes: withoutTokyo })).toThrow(/jp-kanto: JP-13 is not a subdivision/);
  });

  it("keeps reserved and former places out of the country list and requires a decision for new region codes", () => {
    const { subdivisionAlias } = require("cldr-core/supplemental/aliases.json").supplemental.metadata.alias as Parameters<typeof buildReserved>[0]["cldr"];
    const reservedInput: Parameters<typeof buildReserved>[0] = {
      registry: snapshot<RegistrySnapshot>("iana/language-subtag-regions.json"),
      snapshot: snapshot<ReservedSnapshot>("wikidata-reserved-"),
      countryCodes: new Set(sourceCountries.map(({ alpha2 }) => alpha2)),
      unMembers: new Set(territoryContainment.UN._contains),
      cldr: { en: territories("en"), ja: territories("ja"), alpha3: supplemental("codeMappings"), subdivisionAlias },
      subdivisions: allSubdivisions().map(({ code, name }) => ({ code, en: name.en })),
      tidy: (name) => name.normalize("NFC").trim(),
    };
    const { records } = buildReserved(reservedInput);
    expect(records.find(({ code }) => code === "AC")).toMatchObject({ kind: "iso-reserved", parent: "GB", subdivisions: ["SH-AC"] });
    expect(records.find(({ code }) => code === "XA")).toMatchObject({ kind: "user-assigned", parent: "GE", status: "disputed" });
    expect(records.find(({ id }) => id === "artsakh")).toMatchObject({ kind: "de-facto", code: null, until: "2023" });
    expect(records.some(({ code }) => code === "EU" || (code !== null && reservedInput.countryCodes.has(code)))).toBe(false);

    const registry: RegistrySnapshot = { ...reservedInput.registry, regions: [...reservedInput.registry.regions, ["AB", "Unclassified region", null, null]] };
    expect(() => buildReserved({ ...reservedInput, registry })).toThrow(/AB is a region subtag/);
  });

  it("keeps inception precision and checks that census corrections still match the city source", async () => {
    const cityLists = await Promise.all(["GQ", "LI", "IN"].map(async (alpha2) => {
      const cities = (await citiesOf(alpha2))!.map(({ id, name, population }) => ({ id, en: name.en, ja: name.ja ?? null, population }));
      return [alpha2, cities] as const;
    }));
    const triviaInput: Parameters<typeof buildTrivia>[0] = {
      snapshot: snapshot<TriviaSnapshot>("wikidata-trivia-"),
      countries: sourceCountries.map(({ alpha2, name }) => ({ alpha2, en: name.en })),
      itemOf: built.itemOf,
      territoryInfo: supplemental("territoryInfo"),
      cities: new Map(cityLists),
      censusRanked: new Set(["IN"]),
    };
    const byCode = new Map(buildTrivia(triviaInput).records.map((record) => [record.alpha2, record]));
    expect(byCode.get("IN")).toMatchObject({ year: 1947, day: "1947-08-15", largestCity: { en: "Mumbai" } });
    expect(byCode.get("AE")).toMatchObject({ year: 1971, day: null });
    expect(byCode.get("ES")).toMatchObject({ year: null, day: null });
    expect(byCode.get("CA")?.officialLanguages).toEqual(["en", "fr"]);
    expect(byCode.get("GQ")?.largestCity?.en).toBe("Bata");
    expect(byCode.get("LI")?.largestCity?.en).toBe("Schaan");

    const changed = new Map(triviaInput.cities);
    changed.set("GQ", changed.get("GQ")!.map((city) => city.id === "Q3818" ? { ...city, population: null } : city));
    expect(() => buildTrivia({ ...triviaInput, cities: changed })).toThrow(/Q3818 .* has null in \/cities now/);
  });

  it("keeps reused country codes distinct from withdrawn codes and applies the current IOC choices", () => {
    const codes = snapshot<CodesSnapshot>("wikidata-codes-");
    const current = new Set(sourceCountries.map(({ alpha2 }) => alpha2));
    const { records, ioc } = buildWithdrawn(codes, current);
    expect(records.find(({ code }) => code === "CSHH")).toMatchObject({ alpha2: "CS", successors: ["CZ", "SK"] });
    expect(records.find(({ code }) => code === "CSXX")).toMatchObject({ alpha2: "CS", successors: ["ME", "RS"] });
    expect(records.find(({ code }) => code === "AIDJ")).toMatchObject({ alpha2: "AI", reusedBy: "AI", successors: ["DJ"] });
    expect(ioc.get("JP")).toBe("JPN");
    expect(ioc.get("GB")).toBe("GBR");

    const ambiguous = { ...codes, ioc: { ...codes.ioc, JP: ["JPN", "JPA"] } };
    expect(() => buildWithdrawn(ambiguous, current)).toThrow(/JP has IOC codes JPN, JPA and no choice/);
  });
});
