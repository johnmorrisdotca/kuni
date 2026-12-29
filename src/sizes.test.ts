// What a page pays for each entry, measured on the built files (pnpm check builds before it tests). The main
// entry is the countries and their lookups; one country's subdivisions are a small file of their own.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";

import { describe, expect, it } from "vitest";

const KB = 1024;
const size = (path: string): number => {
  if (!existsSync(path)) throw new Error(`${path} is not built: run pnpm build first (pnpm check does)`);

  return statSync(path).size;
};

describe("the built entries", () => {
  it("keep the main entry's ESM under 70 KB", () => {
    expect(size("dist/index.js")).toBeLessThan(70 * KB);
  });

  it("keep Japan's subdivisions under 3.5 KB, and every country's under 14 KB", () => {
    // 3 KB until 1.15.0, when the reader learned retired codes, former names and aliases (about 60 bytes).
    // 3.25 KB until subdivisions carried kind tags (about 150 bytes).
    expect(size("dist/subdivisions/jp.js")).toBeLessThan(3.5 * KB);
    const files = readdirSync("dist/subdivisions").filter((file) => file.endsWith(".js"));
    expect(files).toHaveLength(200);
    for (const file of files) expect(size(`dist/subdivisions/${file}`), file).toBeLessThan(14 * KB);
  });

  it("keep each language's country names under 16 KB, out of the main entry", () => {
    const files = readdirSync("dist/names").filter((file) => file.endsWith(".js"));
    expect(files).toHaveLength(9);
    for (const file of files) expect(size(`dist/names/${file}`), file).toBeLessThan(16 * KB);
    expect(readFileSync("dist/index.js", "utf8")).not.toContain("Japon");
  });

  it("keep each language's subdivision names in their own entry, out of the main entry and the country names", () => {
    const files = readdirSync("dist/subdivision-names").filter((file) => file.endsWith(".js"));
    expect(files).toHaveLength(9);
    for (const file of files) expect(size(`dist/subdivision-names/${file}`), file).toBeLessThan(260 * KB);
    expect(readFileSync("dist/index.js", "utf8")).not.toContain("Cataluña");
    expect(readFileSync("dist/names/es.js", "utf8")).not.toContain("Cataluña");
    expect(readFileSync("dist/names/pt.js", "utf8")).not.toContain("São Paulo");
    const portuguese = readFileSync("dist/subdivision-names/pt.js", "utf8");
    expect(portuguese).toContain("Tóquio");
    expect(portuguese).not.toContain("طوكيو");
    expect(portuguese).not.toContain("Токио");
  });

  it("keep the codes alone under 3 KB", () => {
    expect(size("dist/codes.js")).toBeLessThan(3 * KB);
  });

  it("leave each country's data out of /load and /subdivision-facts, which import it only when asked", () => {
    expect(size("dist/load.js")).toBeLessThan(16 * KB);
    expect(size("dist/subdivision-facts.js")).toBeLessThan(16 * KB);
  });

  it("keep the groupings under 100 KB, out of the main entry", () => {
    expect(size("dist/groupings.js")).toBeLessThan(100 * KB);
  });

  it("keep the withdrawn countries under 12 KB, out of the main entry", () => {
    expect(size("dist/withdrawn.js")).toBeLessThan(12 * KB);
  });

  it("keep the capitals with a role under 8 KB, out of the main entry and out of /facts", () => {
    expect(size("dist/capitals.js")).toBeLessThan(8 * KB);
    expect(readFileSync("dist/index.js", "utf8")).not.toContain("Bloemfontein");
    expect(readFileSync("dist/facts.js", "utf8")).not.toContain("Bloemfontein");
  });

  it("keep the places outside ISO 3166-1 under 8 KB, out of the main entry", () => {
    expect(size("dist/reserved.js")).toBeLessThan(8 * KB);
  });

  it("keep the trivia about every country under 24 KB, out of the main entry and out of /facts", () => {
    expect(size("dist/trivia.js")).toBeLessThan(24 * KB);
    expect(readFileSync("dist/index.js", "utf8")).not.toContain("officialLanguages");
    expect(readFileSync("dist/facts.js", "utf8")).not.toContain("officialLanguages");
  });

  it("keep the facts about every country under 30 KB, out of the main entry", () => {
    expect(size("dist/facts.js")).toBeLessThan(30 * KB);
    // The zones: zone.tab's principal cities and each subdivision's zone, apart from /facts.
    expect(size("dist/zones.js")).toBeLessThan(96 * KB);
  });

  it("keep Japan's subdivision facts under 6 KB, and every country's under 20 KB", () => {
    expect(size("dist/subdivision-facts/jp.js")).toBeLessThan(6 * KB);
    const files = readdirSync("dist/subdivision-facts").filter((file) => file.endsWith(".js"));
    expect(files).toHaveLength(200);
    for (const file of files) expect(size(`dist/subdivision-facts/${file}`), file).toBeLessThan(20 * KB);
  });

  it("keep the core of the cities small, with no city in it, and each tier and country in its own file", () => {
    expect(size("dist/cities.js")).toBeLessThan(25 * KB);
    expect(size("dist/cities/capitals.js")).toBeLessThan(650 * KB);
    expect(size("dist/cities/1m.js")).toBeLessThan(110 * KB);
    expect(size("dist/cities/100k.js")).toBeLessThan(800 * KB);
    const files = readdirSync("dist/cities").filter((file) => /^[a-z]{2}\.js$/.test(file));
    expect(files.length).toBeGreaterThan(190);
    for (const file of files) expect(size(`dist/cities/${file}`), file).toBeLessThan(700 * KB);
  });

  it("keep each part of a split tier small, and each country's light list under three fifths of its full file", () => {
    const parts = readdirSync("dist/cities").filter((file) => /^(capitals|100k)-[a-z0-9-]+\.js$/.test(file));
    expect(parts).toHaveLength(2 * 53);
    for (const file of parts) expect(size(`dist/cities/${file}`), file).toBeLessThan(150 * KB);
    const lists = readdirSync("dist/cities").filter((file) => /^names-[a-z]{2}\.js$/.test(file));
    expect(lists.length).toBeGreaterThan(190);
    for (const file of lists) if (size(`dist/cities/${file.slice(6)}`) > 20 * KB) expect(size(`dist/cities/${file}`), file).toBeLessThan(size(`dist/cities/${file.slice(6)}`) * 0.6);
  });
});
