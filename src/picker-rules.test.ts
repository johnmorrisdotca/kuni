import { describe, expect, it } from "vitest";

import { citiesOf } from "./cities";
import { fold } from "./fold";
import { loadSubdivisions } from "./load";
import { KUNI_PICKER_FIELDS, definePicker } from "./picker";
import { cityState, matchCity, stateCode, statesOf, stateWord, suggestCities } from "./picker-rules";

const states = async (code: string) => (await loadSubdivisions(code))!;

describe("the picker's states", () => {
  it("are called by the country's own word", async () => {
    expect(stateWord("JP", await states("JP"), "en")).toBe("Prefecture");
    expect(stateWord("JP", await states("JP"), "ja")).toBe("都道府県");
    expect(stateWord("CA", await states("CA"), "en")).toBe("Province");
    expect(stateWord("CA", await states("CA"), "ja")).toBe("州");
    expect(stateWord("US", await states("US"), "en")).toBe("State");
    expect(stateWord("GB", await states("GB"), "en")).toBe("Region");
    expect(stateWord("SG", await states("SG"), "en")).toBe("Region");
    expect(stateWord("FR", [], "ja")).toBe("地域");
    expect(stateWord("AD", await states("AD"), "ja")).toBe("教区");
    for (const code of ["KR", "HU", "MT", "TV", "GE"]) {
      expect(stateWord(code, await states(code), "en")).toBe("Region");
      expect(stateWord(code, await states(code), "ja")).toBe("地域");
    }
  });

  it("are the first level, by name in English and in code order in Japanese, keeping a stored deeper code", async () => {
    const list = await states("FR");
    const english = statesOf(list, "", "en");
    expect(english.every((one) => one.level === 1)).toBe(true);
    const names = english.map((one) => fold(one.name.en));
    expect(names).toEqual([...names].sort());
    expect(statesOf(await states("JP"), "", "ja")[0]!.code).toBe("JP-01");
    expect(statesOf(list, "FR-75C", "en").some((one) => one.code === "FR-75C")).toBe(true);
    expect(cityState(list, "FR-75C")).toBe("FR-IDF");
    expect(cityState(list, "")).toBe("");
  });

  it("take a full or a short code and refuse one the country does not have", async () => {
    const list = await states("CA");
    expect(stateCode(list, "CA-ON")).toBe("CA-ON");
    expect(stateCode(list, "on")).toBe("CA-ON");
    expect(stateCode(list, "ca_on")).toBe("CA-ON");
    expect(stateCode(list, "US-WA")).toBe("");
    expect(stateCode(list, " ")).toBe("");
  });
});

describe("the picker's city field", () => {
  it("suggests the state's cities, names that start with what was typed first", async () => {
    const cities = (await citiesOf("CA"))!;
    expect(suggestCities(cities, "CA-ON", "")[0]!.name.en).toBe("Toronto");
    expect(suggestCities(cities, "CA-ON", "tor")[0]!.name.en).toBe("Toronto");
    expect(suggestCities(cities, "CA-BC", "toronto")).toHaveLength(0);
    expect(suggestCities(cities, "", "", 3)).toHaveLength(3);
    expect(suggestCities(cities, "", "onto").some((city) => city.name.en === "Toronto")).toBe(true);
  });

  it("knows a listed city in either language and keeps a town it does not know as no city", async () => {
    const cities = (await citiesOf("CA"))!;
    expect(matchCity(cities, "CA-ON", "toronto")?.name.en).toBe("Toronto");
    expect(matchCity(cities, "", "トロント")?.name.en).toBe("Toronto");
    expect(matchCity(cities, "CA-BC", "Toronto")).toBeNull();
    expect(matchCity(cities, "CA-ON", "Tinytown")).toBeNull();
    expect(matchCity(cities, "CA-ON", "")).toBeNull();
  });

  it("does not guess between two cities of one name when no state is chosen", async () => {
    const cities = (await citiesOf("US"))!;
    expect(matchCity(cities, "", "Springfield")).toBeNull();
    expect(matchCity(cities, "US-IL", "Springfield")?.subdivision).toBe("US-IL");
  });

  it("does not guess between two cities of one name in one state", async () => {
    const cities = (await citiesOf("CN"))!;
    expect(cities.filter((city) => city.subdivision === "CN-GD" && city.name.en === "Chang'an Town")).toHaveLength(2);
    expect(matchCity(cities, "CN-GD", "Chang'an Town")).toBeNull();
  });
});

describe("the picker's entry", () => {
  it("imports and registers nothing without a browser", () => {
    expect(() => definePicker()).not.toThrow();
    expect(KUNI_PICKER_FIELDS).toEqual(["country", "state", "city"]);
  });
});
