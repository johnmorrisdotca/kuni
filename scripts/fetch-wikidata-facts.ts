// Updates the existing facts fields and item IDs from a dated Wikimedia bulk
// dump extract. Run the offline data build after reviewing the dated changes.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { claims, entityId, textValue, valued } from "./dump-claims.ts";
import type { DumpEntity } from "./dump-claims.ts";
import { factsFrom } from "./dump-facts.ts";
import type { FactRows } from "./dump-facts.ts";
import { CAPITAL_ITEMS } from "./facts-config.ts";
import { MEMBERSHIPS } from "./groupings-config.ts";
import { factsChanges } from "./report-wikidata-facts-diff.ts";
import type { FactsExtract } from "./report-wikidata-facts-diff.ts";
import { readManifest, readSource, recordFile, ROOT, sha256, SOURCES_DIR, writeManifest } from "./sources.ts";

interface Dump {
  source: string;
  index: string;
  read: string;
  items: Record<string, DumpEntity | null>;
}

const DISPUTED = new Set(["EH", "PS", "TW", "XK"]);
const COUNTY_CAPITALS = new Set(["GB-CAM", "GB-DBY", "GB-DEV", "GB-ESX", "GB-GLS", "GB-HAM", "GB-KEN", "GB-LEC", "GB-LIN", "GB-NTT"]);
const id = (value: unknown): value is string => typeof value === "string" && /^Q\d+$/.test(value);
const subjectKey = (code: string, item: unknown): string => `${code}/${String(item)}`;

const factIds = (snapshot: FactsExtract): Set<string> => new Set([
  ...Object.values(snapshot.answers).flatMap((groups) => Object.values(groups).flat(2).filter(id)),
  ...Object.values(CAPITAL_ITEMS).map(({ item }) => item),
]);

const main = (): void => {
  const manifest = readManifest();
  const old = manifest.files.find(({ path }) => /^wikidata-facts-\d{4}-\d\d-\d\d\.json$/.test(path));
  if (old === undefined) throw new Error("No pinned Wikidata facts file in sources.json");
  const before = JSON.parse(readSource(manifest, old.path).text) as FactsExtract & { licence: string };
  const input = process.argv[2];
  const chooseIds = input === "--ids";
  const ids = factIds(before);
  if (!chooseIds && input === undefined) throw new Error("Supply the subset JSON from scripts/extract-wikidata-code-items.py --facts");
  const partial = chooseIds ? process.argv[3] : input;
  const dump = partial === undefined ? undefined : JSON.parse(readFileSync(partial, "utf8")) as Dump;
  const entities = new Map<string, DumpEntity>();
  for (const [id, entry] of Object.entries(dump?.items ?? {})) if (entry !== null) entities.set(id, entry);

  const countryPairs = new Set<string>();
  const subdivisionPairs = new Set<string>();
  for (const [field, groups] of Object.entries(before.answers)) {
    if (field === "pinned") continue;
    const pairs = field.startsWith("subdivision") ? subdivisionPairs : countryPairs;
    for (const [code, rows] of Object.entries(groups)) {
      for (const [subject] of rows) if (id(subject)) pairs.add(subjectKey(code, subject));
    }
  }
  const countrySubjects = new Set([...countryPairs].map((key) => key.split("/")[1]!));
  const subjects = new Set([...countrySubjects, ...[...subdivisionPairs].map((key) => key.split("/")[1]!)]);
  for (const subject of subjects) {
    for (const property of countrySubjects.has(subject) ? ["P36", "P47"] : ["P36"]) {
      for (const { mainsnak } of valued(claims(entities.get(subject), property))) {
        const related = entityId(mainsnak);
        if (related !== null) ids.add(related);
      }
    }
  }
  if (chooseIds) {
    console.log(JSON.stringify([...ids].sort()));
    return;
  }
  if (dump === undefined) throw new Error("Expected a Wikidata bulk-dump subset");
  const tag = dump.read.replaceAll("-", "");
  const base = `https://dumps.wikimedia.org/wikidatawiki/${tag}/wikidatawiki-${tag}-pages-articles-multistream`;
  if (!/^\d{4}-\d\d-\d\d$/.test(dump.read) || dump.source !== `${base}.xml.bz2` || dump.index !== `${base}-index.txt.bz2`) {
    throw new Error("Expected a dated Wikimedia bulk dump and its matching index");
  }
  const missing = [...ids].filter((item) => !(item in dump.items));
  if (missing.length > 0) throw new Error(`Incomplete subset. Run data:facts --ids ${input} to include: ${missing.join(", ")}`);

  const memberships = new Set(MEMBERSHIPS.map(({ item }) => item));
  const rebuilt: Record<string, FactRows> = { ...factsFrom(entities, memberships, CAPITAL_ITEMS) };
  const answers: FactsExtract["answers"] = {};
  for (const [field, groups] of Object.entries(rebuilt)) {
    const previous = before.answers[field] ?? {};
    const pairs = field.startsWith("subdivision") ? subdivisionPairs : countryPairs;
    const property = field.startsWith("subdivision") ? "P300" : "P297";
    const out: Record<string, unknown[][]> = {};
    for (const code of [...new Set([...Object.keys(previous), ...Object.keys(groups)])].sort()) {
      const nextRows = groups[code] ?? [];
      const rows = nextRows.filter(([subject]) => field === "pinned" || pairs.has(subjectKey(code, subject)));
      const pinned = previous[code] ?? [];
      if (DISPUTED.has(code) || (field === "items" && code === "SU")) {
        if (pinned.length > 0) out[code] = pinned;
        continue;
      }
      const preserved = pinned.filter(([subject]) => {
        const entity = id(subject) ? entities.get(subject) : undefined;
        if (field === "pinned") return entity === undefined;
        if (field === "subdivisionCapitals" && COUNTY_CAPITALS.has(code) && rows.length === 0) return true;
        return !valued(claims(entity, property)).some(({ mainsnak }) => textValue(mainsnak) === code);
      });
      const overridden = new Set(preserved.map(([subject]) => subject));
      const combined = [...rows.filter(([subject]) => !overridden.has(subject)), ...preserved];
      if (combined.length > 0) out[code] = combined;
    }
    answers[field] = out;
  }

  const after: FactsExtract = { source: dump.source, read: dump.read, columns: before.columns, answers };
  const path = `wikidata-facts-${dump.read}.json`;
  const text = `{
  "source": ${JSON.stringify(after.source)},
  "licence": ${JSON.stringify(before.licence)},
  "read": ${JSON.stringify(after.read)},
  "index": ${JSON.stringify(dump.index)},
  "columns": ${JSON.stringify(after.columns)},
  "answers": {
${Object.entries(answers).map(([field, groups]) => `    ${JSON.stringify(field)}: {\n${Object.entries(groups).map(([code, rows]) => `      ${JSON.stringify(code)}: ${JSON.stringify(rows)}`).join(",\n")}\n    }`).join(",\n")}
  }
}
`;
  const afterReport = factsChanges(before, after);
  if (path === old.path && !afterReport.includes("\n## ")) return;
  writeFileSync(join(ROOT, "docs", "wikidata-facts-dump-diff.md"), afterReport + "\n");
  writeFileSync(join(SOURCES_DIR, path), text);
  writeManifest(recordFile({ files: manifest.files.filter(({ path }) => path !== old.path) }, {
    path, url: dump.source, read: dump.read, sha256: sha256(text),
    note: `Wikidata country and subdivision facts rebuilt from the dated multistream bulk dump and its index (${dump.index}; CC0)`,
  }));
  if (path !== old.path) unlinkSync(join(SOURCES_DIR, old.path));
  console.log(`Wrote data-sources/${path} and docs/wikidata-facts-dump-diff.md.`);
};

main();
