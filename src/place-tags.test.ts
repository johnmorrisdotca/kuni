import { describe, expect, it } from "vitest";

import { countries } from "./index";
import { cityNamesOf, placeFacets, placeTagsMatching, searchPlaces, TAGS } from "./places";
import { loadCities } from "./cities";
import { groupings } from "./groupings";
import { reservedPlaces } from "./reserved";
import { allSubdivisions } from "./subdivisions";
import { withdrawnCountries } from "./withdrawn";
import { TAG_LANGUAGES } from "./tags";

const ids = new Set<string>(TAGS.map(({ id }) => id));
const parents = new Map<string, string | undefined>(TAGS.map(({ id, parent }) => [id, parent]));
const records = async () => [
  ...countries(),
  ...allSubdivisions(),
  ...withdrawnCountries(),
  ...reservedPlaces(),
  ...groupings(),
  ...(await loadCities("capitals")).cities,
  ...(await loadCities("1m")).cities,
  ...(await loadCities("100k")).cities,
];

describe("the place tag vocabulary", () => {
  it("has a unique id, a reading, a name and search words in every language, and a known parent", () => {
    expect(ids.size).toBe(TAGS.length);
    for (const tag of TAGS) {
      expect(tag.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(tag.reading, tag.id).toMatch(/^[\p{Script=Hiragana}ー]+$/u);
      for (const lang of TAG_LANGUAGES) {
        expect(tag[lang].length, `${tag.id} ${lang}`).toBeGreaterThan(0);
        expect(tag.search[lang].length, `${tag.id} ${lang}`).toBeGreaterThan(0);
      }
      if (tag.parent !== undefined) expect(ids.has(tag.parent), tag.id).toBe(true);
    }
  });

  it("finds each tag by its id, reading, names and search words", () => {
    for (const tag of TAGS) {
      for (const term of [tag.id, tag.reading, ...TAG_LANGUAGES.flatMap((lang) => [tag[lang], ...tag.search[lang]])]) {
        expect(placeTagsMatching(term), `${tag.id}: ${term}`).toContain(tag.id);
      }
    }
  });
});

describe("the tags of the records", () => {
  it("gives every record known tags, sorted, once each, with their parents, and uses every tag", async () => {
    const used = new Set<string>();
    for (const { tags } of await records()) {
      expect(tags.length).toBeGreaterThan(0);
      expect([...new Set(tags)].sort()).toEqual([...tags]);
      for (const id of tags) {
        used.add(id);
        const parent = parents.get(id);
        if (parent !== undefined) expect(tags).toContain(parent);
      }
    }
    expect([...ids].filter((id) => !used.has(id))).toEqual([]);
  });

  it("gives a country's light city list the same tags as its full one", async () => {
    const tokyo = (await cityNamesOf("JP"))!.find((city) => city.name.ja === "東京都")!;
    expect(tokyo.tags).toEqual(["city", "national-capital"]);
  });
});

describe("searching by kind of place", () => {
  it.each([
    ["island countries", "island-country"],
    ["島国", "island-country"],
    ["しまぐに", "island-country"],
    ["県", "prefecture"],
    ["とどうふけん", "prefecture"],
    ["national capitals", "national-capital"],
    ["首都", "national-capital"],
    ["pays enclavé", "landlocked"],
    ["昔の国", "former-country"],
    ["国際機関", "international-grouping"],
  ])("finds %s", async (query, tag) => {
    const found = await searchPlaces(query);
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]!.tags).toContain(tag);
  });

  it("filters by tag and counts before the limit", async () => {
    const japan = await placeFacets("", { country: "JP", tag: "prefecture" });
    expect(japan.total).toBe(47);
    expect(japan.tags.prefecture).toBe(47);
    expect(japan.tags.subdivision).toBe(47);
    expect(await searchPlaces("", { country: "JP", tag: "prefecture", limit: 100 })).toHaveLength(47);
    expect((await searchPlaces("Japan", { tag: "island-country" }))[0]).toMatchObject({ kind: "country", country: { alpha2: "JP" } });
    expect(await searchPlaces("Japan", { tag: "landlocked" })).toEqual([]);
  });

  it("keeps an exact name ahead of a kind, and finds nothing for a made-up word", async () => {
    expect((await searchPlaces("Japan"))[0]).toMatchObject({ kind: "country", country: { alpha2: "JP" } });
    expect(await searchPlaces("zzqxv")).toEqual([]);
    expect(placeTagsMatching("zzqxv")).toEqual([]);
  });
});
