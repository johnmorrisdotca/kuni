// Packs the package the way it is published (`npm pack`, npm and not pnpm), installs the tarball into an
// empty project, and uses it as somebody who installed it would: every entry in `exports` imported by ESM and
// loaded by `require`, one country's subdivisions by their own subpath, /load's dynamic import in both
// module systems, and the types checked by TypeScript under Node's own resolution for both. A package whose
// `exports` name a file that is not in the tarball fails here, before it can be published.
// `pnpm test:package` builds first.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
type ExportTarget = string | { [condition: string]: ExportTarget };

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  name: string;
  version: string;
  main: string;
  module: string;
  types: string;
  exports: Record<string, ExportTarget>;
  files: string[];
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};
const windows = process.platform === "win32";
const scratch = mkdtempSync(join(tmpdir(), "kuni-package-"));

// Run a command and hand back what it printed. On Windows, npm is a .cmd file, which only a shell runs.
function run(command: string, args: string[], cwd: string, viaShell = false) {
  const shell = viaShell && windows;
  const ran = spawnSync(shell && /[\\/]/.test(command) ? `"${command}"` : command, args, { cwd, encoding: "utf8", shell });
  if (ran.status !== 0) {
    console.error(`FAIL ${command} ${args.join(" ")}\n${ran.stdout}\n${ran.stderr}`);
    process.exit(1);
  }

  return ran.stdout;
}

function fail(message: string) {
  console.error(`FAIL ${message}`);
  process.exit(1);
}

// 1. Pack, with npm.
const packed = JSON.parse(run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", scratch], root, true)) as { filename: string; size: number; files: { path: string }[] }[];
const tarball = join(scratch, packed[0].filename);
const inTarball = new Set(packed[0].files.map((file) => file.path));
console.log(`ok   npm pack: ${packed[0].filename}, ${packed[0].files.length} files, ${Math.round(packed[0].size / 1024)} KB packed`);
// The package depends on nothing at run time: chizu and the data sources are for the demo and the build only.
if (Object.keys(pkg.dependencies ?? {}).length > 0 || Object.keys(pkg.peerDependencies ?? {}).length > 0) fail(`package.json has run-time dependencies: ${JSON.stringify({ ...pkg.dependencies, ...pkg.peerDependencies })}`);
if ([...inTarball].some((file) => file.endsWith(".js") && file !== "dist/element.js" && /chizu/.test(readFileSync(join(root, file), "utf8")))) fail("a core built file names chizu");
console.log("ok   no run-time npm dependency; the optional Chizu loader stays in the browser element entry");
const shipped = [...inTarball].filter((file) => file.startsWith("docs/") || file.startsWith("data-sources/") || /\.(webp|png|jpe?g|gif)$/.test(file));
if (shipped.length > 0) fail(`the tarball holds pictures, docs or data sources: ${shipped.join(", ")}`);
console.log("ok   no picture, nothing from docs/ and nothing from data-sources/ is in the tarball");

// 2. Everything package.json points at is in the tarball; a wildcard is checked through Japan's file.
const targets = (entry: ExportTarget): string[] => (typeof entry === "string" ? [entry] : Object.values(entry).flatMap(targets));
const pointed = [pkg.main, pkg.module, pkg.types, ...Object.values(pkg.exports).flatMap(targets)].map((file) => file.replace("*", "jp"));
for (const file of new Set(pointed)) if (!inTarball.has(file.replace(/^\.\//, ""))) fail(`package.json points at ${file}, which is not in the tarball`);
console.log(`ok   every file package.json points at is in the tarball (${new Set(pointed).size})`);
for (const named of pkg.files) {
  if (![...inTarball].some((file) => file === named || file.startsWith(`${named}/`))) fail(`package.json's files names ${named}, which is not in the tarball`);
}
const countryFiles = [...inTarball].filter((file) => /^dist\/subdivisions\/[a-z]{2}\.js$/.test(file));
if (countryFiles.length !== 200) fail(`the tarball has ${countryFiles.length} country files, not 200`);
const factFiles = [...inTarball].filter((file) => /^dist\/subdivision-facts\/[a-z]{2}\.js$/.test(file));
if (factFiles.length !== 200) fail(`the tarball has ${factFiles.length} countries' subdivision facts, not 200`);
const cityFiles = [...inTarball].filter((file) => /^dist\/cities\/[a-z]{2}\.js$/.test(file));
if (cityFiles.length < 190) fail(`the tarball has ${cityFiles.length} countries' cities, not about 200`);
for (const tier of ["capitals", "1m", "100k"]) if (!inTarball.has(`dist/cities/${tier}.js`)) fail(`the tarball has no dist/cities/${tier}.js`);
console.log(`ok   everything in package.json's files is in the tarball, the 200 countries' files and ${cityFiles.length} countries' cities`);

// 3. Install it into an empty project.
const project = join(scratch, "project");
mkdirSync(project);
writeFileSync(join(project, "package.json"), JSON.stringify({ name: "scratch", private: true, version: "0.0.0" }));
run("npm", ["install", "--no-audit", "--no-fund", "--silent", tarball], project, true);
console.log("ok   npm install of the tarball");

// What the built package in this checkout answers: the installed one must answer the same.
const local = await import(new URL("../dist/index.js", import.meta.url).href) as typeof import("../src/index.ts");
const localSubdivisions = await import(new URL("../dist/subdivisions.js", import.meta.url).href) as typeof import("../src/subdivisions.ts");
const expected = {
  japan: local.country("JP")?.name.ja,
  germany: local.countryByName("ドイツ")?.alpha2,
  holland: local.countryByName("Holland")?.alpha2,
  ontario: localSubdivisions.subdivisionByName("オンタリオ州", { country: "CA" })?.code,
  tokyo: localSubdivisions.subdivision("JP-13")?.reading,
};

// 4. Every entry in `exports`, by ESM and by require, and the subpaths a page would use.
const entries = Object.keys(pkg.exports)
  .filter((key) => key !== "./package.json")
  .map((key) => (key === "." ? pkg.name : `${pkg.name}/${key.slice(2).replace("*", "jp")}`));
const probe = `
const answers = (m, s) => ({
  japan: m.country("JP")?.name.ja,
  germany: m.countryByName("ドイツ")?.alpha2,
  holland: m.countryByName("Holland")?.alpha2,
  ontario: s.subdivisionByName("オンタリオ州", { country: "CA" })?.code,
  tokyo: s.subdivision("JP-13")?.reading,
});
const wanted = ${JSON.stringify(JSON.stringify(expected))};`;
writeFileSync(
  join(project, "esm.mjs"),
  `${entries.map((entry, at) => `import * as m${at} from ${JSON.stringify(entry)};`).join("\n")}
import japan from "${pkg.name}/subdivisions/jp";
import { loadSubdivisions } from "${pkg.name}/load";
import { facts } from "${pkg.name}/facts";
import { subdivisionTimeZone, timeZoneAt } from "${pkg.name}/zones";
import { membersOf } from "${pkg.name}/groupings";
import { withdrawn } from "${pkg.name}/withdrawn";
import { capitalsOf } from "${pkg.name}/capitals";
import { reservedPlace } from "${pkg.name}/reserved";
import { trivia } from "${pkg.name}/trivia";
import { loadSubdivisionFacts } from "${pkg.name}/subdivision-facts";
import { subdivisionReforms } from "${pkg.name}/subdivision-reforms";
import { citySet, loadCities, citiesOf } from "${pkg.name}/cities";
import { capitalCities } from "${pkg.name}/cities/capitals";
import japanCities from "${pkg.name}/cities/jp";
import japanNames from "${pkg.name}/cities/names-jp";
import { searchPlaces, cityNamesOf } from "${pkg.name}/places";
import frenchNames from "${pkg.name}/names/fr";
import { names as chineseNames } from "${pkg.name}/names/zh-Hans";
import spanishSubdivisions from "${pkg.name}/subdivision-names/es";
import { names as germanSubdivisions } from "${pkg.name}/subdivision-names/de";
${probe}
const all = [${entries.map((_, at) => `m${at}`).join(", ")}];
const names = ${JSON.stringify(entries)};
all.forEach((m, at) => { if (Object.keys(m).length === 0) throw new Error(names[at] + " exports nothing"); });
if (JSON.stringify(answers(m0, m${entries.indexOf(`${pkg.name}/subdivisions`)})) !== wanted) throw new Error("the installed package answered " + JSON.stringify(answers(m0, m2)));
if (m0.VERSION !== ${JSON.stringify(pkg.version)}) throw new Error("VERSION is " + m0.VERSION);
if (japan.length !== 47 || japan[12].code !== "JP-13") throw new Error("subdivisions/jp gave " + japan.length);
if (facts("JP")?.drivingSide !== "left") throw new Error("facts(JP) gave " + JSON.stringify(facts("JP")));
if (subdivisionTimeZone("US-WA")?.zone !== "America/Los_Angeles" || timeZoneAt("US", { lat: 13.47, lon: 144.75 })?.zone !== "Pacific/Guam") throw new Error("the zones gave " + JSON.stringify(subdivisionTimeZone("US-WA")));
if (withdrawn("SU")[0]?.name.en !== "Soviet Union" || m0.country("DE")?.ioc !== "GER") throw new Error("withdrawn or ioc gave " + JSON.stringify(withdrawn("SU")));
if (capitalsOf("ZA")?.map((one) => one.role).join() !== "administrative,legislative,judicial" || capitalsOf("JP") !== null) throw new Error("capitalsOf gave " + JSON.stringify(capitalsOf("ZA")));
if (reservedPlace("IC")?.parent !== "ES" || m0.country("IC") !== null) throw new Error("reservedPlace(IC) gave " + JSON.stringify(reservedPlace("IC")));
if (trivia("AU")?.largestCity?.name.en !== "Sydney") throw new Error("trivia(AU) gave " + JSON.stringify(trivia("AU")));
if (membersOf("g7")?.length !== 7) throw new Error("membersOf(g7) gave " + membersOf("g7"));
if ((await loadSubdivisionFacts("JP"))?.[0].capital?.ja !== "札幌市") throw new Error("loadSubdivisionFacts(JP) did not load");
if (subdivisionReforms("VN")?.effective !== "2025-06-12" || subdivisionReforms("JP") !== null) throw new Error("subdivisionReforms gave " + subdivisionReforms("VN")?.effective);
if (citySet(capitalCities()).byId("Q90")?.name.en !== "Paris") throw new Error("the cities did not find Paris");
if (japanNames.length !== japanCities.length || (await cityNamesOf("JP")).length !== japanCities.length) throw new Error("cities/names-jp is not /cities/jp");
if (!(await searchPlaces("toky", { match: "start" })).some((hit) => hit.kind === "city" && hit.city.id === "Q1490")) throw new Error("searchPlaces from the start found no Tokyo");
if ((await citiesOf("JP")).length !== japanCities.length) throw new Error("citiesOf(JP) is not /cities/jp");
if ((await loadCities("capitals")).cities.length !== capitalCities().length) throw new Error("loadCities(capitals) did not load");
const canada = await loadSubdivisions("CA");
if (canada.length !== 13) throw new Error("loadSubdivisions(CA) gave " + canada?.length);
if (frenchNames.countryName("JP") !== "Japon" || frenchNames.countryByName("allemagne") !== "DE" || chineseNames.countryName("JP") !== "日本") throw new Error("names/fr or names/zh-Hans gave " + frenchNames.countryName("JP"));
if (spanishSubdivisions.subdivisionName("JP-13") !== "Tokio" || germanSubdivisions.subdivisionName("DE-BY") !== "Bayern") throw new Error("subdivision-names gave " + spanishSubdivisions.subdivisionName("JP-13"));
console.log(names.join(" "));
`,
);
writeFileSync(
  join(project, "cjs.cjs"),
  `const names = ${JSON.stringify(entries)};
${probe}
for (const name of names) { const m = require(name); if (Object.keys(m).length === 0) throw new Error(name + " exports nothing"); }
if (JSON.stringify(answers(require(${JSON.stringify(pkg.name)}), require("${pkg.name}/subdivisions"))) !== wanted) throw new Error("the package answered differently by require");
if (require("${pkg.name}/names/fr").names.countryName("JP") !== "Japon" || require("${pkg.name}/names/ar").default.countryByName("اليابان") !== "JP") throw new Error("names by require");
const { SUBDIVISIONS } = require("${pkg.name}/subdivisions/jp");
if (SUBDIVISIONS.length !== 47) throw new Error("subdivisions/jp by require gave " + SUBDIVISIONS.length);
if (require("${pkg.name}/facts").facts("US").measurement !== "US") throw new Error("facts by require");
if (require("${pkg.name}/groupings").grouping("eu").members.length !== 27) throw new Error("groupings by require");
if (require("${pkg.name}/withdrawn").withdrawn("YU")[0].successors.length !== 1) throw new Error("withdrawn by require");
if (require("${pkg.name}/subdivision-reforms").subdivisionReforms("VN").units.length !== 34) throw new Error("subdivisionReforms by require");
if (require("${pkg.name}/reserved").reservedPlaces().length !== 14) throw new Error("reserved by require");
if (require("${pkg.name}/trivia").allTrivia().length !== 250) throw new Error("trivia by require");
if (require("${pkg.name}/cities").citySet(require("${pkg.name}/cities/capitals").capitalCities()).byId("Q90")?.name.en !== "Paris") throw new Error("cities by require");
require("${pkg.name}/cities").citiesOf("JP").then((list) => {
  if (list.length !== require("${pkg.name}/cities/jp").CITIES.length) throw new Error("citiesOf by require gave " + list.length);
});
require("${pkg.name}/subdivision-facts").loadSubdivisionFacts("CA").then((list) => {
  if (list.length !== 13) throw new Error("loadSubdivisionFacts by require gave " + list.length);
});
require("${pkg.name}/load").loadSubdivisions("JP").then((list) => {
  if (list.length !== 47) throw new Error("loadSubdivisions by require gave " + list.length);
  console.log(names.join(" "));
});
`,
);
console.log(`ok   import:  ${run(process.execPath, ["esm.mjs"], project).trim()}`);
console.log(`ok   require: ${run(process.execPath, ["cjs.cjs"], project).trim()}`);

// 5. The types, as TypeScript finds them through `exports` under Node's resolution, from ESM and from CommonJS.
const typed = `import { country, countryByName, type Country } from "${pkg.name}";
import { COUNTRY_CODES, isCountryCode, type CountryCode } from "${pkg.name}/codes";
import { subdivision, subdivisionByName, type Subdivision } from "${pkg.name}/subdivisions";
import japan from "${pkg.name}/subdivisions/jp";
import { loadSubdivisions } from "${pkg.name}/load";
import { facts, type CountryFacts } from "${pkg.name}/facts";
import { grouping, type Grouping } from "${pkg.name}/groupings";
import { withdrawn, type WithdrawnCountry } from "${pkg.name}/withdrawn";
import { reservedPlace, type ReservedPlace } from "${pkg.name}/reserved";
import { trivia, type CountryTrivia } from "${pkg.name}/trivia";
import { loadSubdivisionFacts, type SubdivisionFacts } from "${pkg.name}/subdivision-facts";
import { subdivisionReforms, type SubdivisionReform } from "${pkg.name}/subdivision-reforms";
import japanFacts from "${pkg.name}/subdivision-facts/jp";
import { citySet, citiesOf, type City, type CityTier } from "${pkg.name}/cities";
import { capitalCities } from "${pkg.name}/cities/capitals";
import japanCities from "${pkg.name}/cities/jp";
import frenchNames, { type Names, type NamesLanguage } from "${pkg.name}/names/fr";

const frenchLanguage: NamesLanguage = frenchNames.language;
const allNames: Names = frenchNames;
const paris: City | null = citySet(capitalCities()).byId("Q90");
const tier: CityTier = "1m";
const inJapan: Promise<readonly City[] | null> = citiesOf("JP");
const tokyo: City | undefined = japanCities[0];
const fact: CountryFacts | null = facts("JP");
const body: Grouping | null = grouping("eu");
const old: readonly WithdrawnCountry[] = withdrawn("SU");
const canaries: ReservedPlace | null = reservedPlace("IC");
const quizzed: CountryTrivia | null = trivia("JP");
const prefectureFacts: Promise<readonly SubdivisionFacts[] | null> = loadSubdivisionFacts("JP");
const reform: SubdivisionReform | null = subdivisionReforms("VN");
const firstFact: SubdivisionFacts | undefined = japanFacts[0];
const one: Country | null = country("JP");
const code: CountryCode = COUNTRY_CODES[0];
const known: boolean = isCountryCode("JP");
const place: Subdivision | null = subdivision("JP-13") ?? subdivisionByName("Ontario");
const first: Subdivision | undefined = japan[0];
const later: Promise<readonly Subdivision[] | null> = loadSubdivisions("CA");
export { allNames, canaries, quizzed, frenchLanguage, inJapan, paris, tier, tokyo, old, body, code, fact, first, firstFact, known, later, one, place, prefectureFacts, reform, countryByName };
`;
writeFileSync(join(project, "types.mts"), typed);
writeFileSync(join(project, "types.cts"), typed);
writeFileSync(
  join(project, "tsconfig.json"),
  JSON.stringify({ compilerOptions: { module: "nodenext", moduleResolution: "nodenext", target: "es2022", strict: true, noEmit: true, types: [], skipLibCheck: false }, files: ["types.mts", "types.cts"] }),
);
run(process.execPath, [join(root, "node_modules", "typescript", "bin", "tsc"), "-p", project], project);
console.log("ok   types: every entry resolves and checks under nodenext, from ESM (.mts) and CommonJS (.cts)");

rmSync(scratch, { recursive: true, force: true });
console.log("the package installs and runs as published, on", process.platform, process.version);
