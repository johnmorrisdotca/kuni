// Rebuilds the IOC and withdrawn-code snapshot from the wanted item rows
// extracted from Wikimedia's public bulk dump by extract-wikidata-code-items.py.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { best, claims, entityId, labelOf, qualifierDays, quantity, textValue, timeDay, valued } from "./dump-claims.ts";
import type { DumpEntity, Statement } from "./dump-claims.ts";
import { readManifest, readSource, recordFile, ROOT, sha256, SOURCES_DIR, writeManifest } from "./sources.ts";

type CodeStatement = [property: string, value: string, rank: string, start: string | null, end: string | null];
type Successor = [id: string, alpha2: string | null];
interface WithdrawnItem {
  id: string;
  en: string | null;
  ja: string | null;
  began: string[];
  ended: string[];
  codes: CodeStatement[];
  successors: Successor[];
}
interface Codes {
  ioc: Record<string, string[]>;
  withdrawn: Record<string, WithdrawnItem[]>;
}
interface Names {
  countries: Record<string, { id: string }[]>;
}
interface Dump {
  source: string;
  index: string;
  mirror?: string;
  read: string;
  items: Record<string, DumpEntity | null>;
}

const sorted = (values: string[]): string[] => [...new Set(values)].sort();
const sortedRows = <T>(rows: T[]): T[] => sorted(rows.map((row) => JSON.stringify(row))).map((row) => JSON.parse(row) as T);
const texts = (statements: Statement[]): string[] => sorted(statements.flatMap(({ mainsnak }) => textValue(mainsnak) ?? []));
const dates = (statements: Statement[]): string[] => sorted(statements.flatMap(({ mainsnak }) => timeDay(mainsnak) ?? []));
const codeValue = (statement: Statement): string | null => {
  const text = textValue(statement.mainsnak);
  const amount = quantity(statement.mainsnak);
  return text ?? (amount === null ? null : String(amount.amount));
};

export const codeIds = (names: Names, baseline: Codes): string[] => {
  const held = Object.values(baseline.withdrawn).flat();
  return sorted([
    ...Object.values(names.countries).flat().map(({ id }) => id),
    ...held.map(({ id }) => id),
    ...held.flatMap(({ successors }) => successors.map(([id]) => id)),
  ]);
};

export const rebuildCodes = (names: Names, baseline: Codes, items: Dump["items"]): { codes: Codes; retained: string[] } => {
  const retained: string[] = [];
  const ioc: Codes["ioc"] = {};
  for (const [code, rows] of Object.entries(names.countries)) {
    const current = rows.filter(({ id }) => texts(valued(claims(items[id] ?? undefined, "P297"))).includes(code));
    const values = sorted(current.flatMap(({ id }) => texts(best(claims(items[id] ?? undefined, "P984")))));
    // Without an item for the pinned alpha-2 code, its previous IOC value is the only known one.
    if (current.length === 0 && baseline.ioc[code] !== undefined) {
      ioc[code] = baseline.ioc[code];
      retained.push(`IOC ${code}`);
    } else if (values.length > 0) {
      ioc[code] = values;
    }
  }

  const withdrawn: Codes["withdrawn"] = {};
  for (const [code, rows] of Object.entries(baseline.withdrawn)) {
    withdrawn[code] = rows.map((previous) => {
      const entity = items[previous.id] ?? undefined;
      if (!texts(best(claims(entity, "P773"))).includes(code)) {
        retained.push(`${code} ${previous.id}`);
        return previous;
      }
      const codes: CodeStatement[] = [];
      for (const property of ["P297", "P298", "P299"]) {
        for (const statement of claims(entity, property)) {
          const value = codeValue(statement);
          if (statement.mainsnak?.snaktype !== "value" || value === null || statement.rank === undefined) continue;
          for (const start of qualifierDays(statement, "P580")) {
            for (const end of qualifierDays(statement, "P582")) codes.push([property, value, statement.rank, start, end]);
          }
        }
      }
      const successors: Successor[] = [];
      for (const property of ["P1366", "P156"]) {
        for (const { mainsnak } of best(claims(entity, property))) {
          const id = entityId(mainsnak);
          if (id === null) continue;
          if (items[id] === undefined) {
            const held = previous.successors.filter(([heldId]) => heldId === id);
            if (held.length === 0) throw new Error(`Include successor ${id} in the bulk-dump subset for ${code}`);
            successors.push(...held);
            retained.push(`${code} ${previous.id} successor ${id}`);
            continue;
          }
          const alpha2 = texts(best(claims(items[id] ?? undefined, "P297")));
          for (const value of alpha2.length === 0 ? [null] : alpha2) successors.push([id, value]);
        }
      }
      return {
        id: previous.id,
        en: labelOf(entity, "en"),
        ja: labelOf(entity, "ja"),
        began: dates(best(claims(entity, "P571"))),
        ended: dates(best(claims(entity, "P576"))),
        codes: sortedRows(codes),
        successors: sortedRows(successors),
      };
    });
  }
  return { codes: { ioc, withdrawn }, retained };
};

const diff = (baseline: Codes, rebuilt: Codes, date: string): string[] => {
  const changed: string[] = [];
  const line = (key: string, left: unknown, right: unknown): void => {
    const before = JSON.stringify(left ?? null);
    const after = JSON.stringify(right ?? null);
    if (before !== after) changed.push(`- ${date} ${key}: ${before} -> ${after}`);
  };
  for (const code of sorted([...Object.keys(baseline.ioc), ...Object.keys(rebuilt.ioc)])) {
    line(`IOC ${code}`, baseline.ioc[code], rebuilt.ioc[code]);
  }
  for (const [code, rows] of Object.entries(baseline.withdrawn)) {
    for (const [index, previous] of rows.entries()) {
      const next = rebuilt.withdrawn[code]![index]!;
      for (const field of ["en", "ja", "began", "ended", "codes", "successors"] as const) {
        line(`${code} ${previous.id} ${field}`, previous[field], next[field]);
      }
    }
  }
  return changed;
};

const main = (): void => {
  const manifest = readManifest();
  const namesFile = manifest.files.find(({ path }) => /^wikidata-\d{4}-\d\d-\d\d\.json$/.test(path));
  const codesFile = manifest.files.find(({ path }) => /^wikidata-codes-\d{4}-\d\d-\d\d\.json$/.test(path));
  if (namesFile === undefined || codesFile === undefined) throw new Error("Both pinned Wikidata snapshots must be in sources.json");
  const names = JSON.parse(readSource(manifest, namesFile.path).text) as Names;
  const baseline = JSON.parse(readSource(manifest, codesFile.path).text) as Codes & { licence: string; columns: unknown };
  const input = process.argv[2];
  if (input === "--ids") {
    console.log(JSON.stringify(codeIds(names, baseline)));
    return;
  }
  if (input === undefined) throw new Error("Supply the subset JSON from scripts/extract-wikidata-code-items.py");
  const dump = JSON.parse(readFileSync(input, "utf8")) as Dump;
  const tag = dump.read.replaceAll("-", "");
  const base = `https://dumps.wikimedia.org/wikidatawiki/${tag}/wikidatawiki-${tag}-pages-articles-multistream`;
  const mirror = dump.source.replace("https://dumps.wikimedia.org/", "https://ftp.acc.umu.se/mirror/wikimedia.org/dumps/");
  if (!/^\d{4}-\d\d-\d\d$/.test(dump.read) || dump.source !== `${base}.xml.bz2` || dump.index !== `${base}-index.txt.bz2` ||
      (dump.mirror !== undefined && dump.mirror !== mirror)) {
    throw new Error("Expected a dated Wikimedia bulk dump and its matching index");
  }
  const missing = codeIds(names, baseline).filter((id) => !(id in dump.items));
  if (missing.length > 0) throw new Error(`Incomplete bulk-dump subset. Missing: ${missing.join(", ")}`);
  const { codes, retained } = rebuildCodes(names, baseline, dump.items);
  const changed = diff(baseline, codes, dump.read);
  const path = `wikidata-codes-${dump.read}.json`;
  const block = (values: Record<string, unknown>): string =>
    Object.keys(values).sort().map((key) => `    ${JSON.stringify(key)}: ${JSON.stringify(values[key])}`).join(",\n");
  const text = `{
  "source": ${JSON.stringify(dump.source)},
  "licence": ${JSON.stringify(baseline.licence)},
  "read": ${JSON.stringify(dump.read)},
  "index": ${JSON.stringify(dump.index)},${dump.mirror === undefined ? "" : `\n  "mirror": ${JSON.stringify(dump.mirror)},`}
  "columns": ${JSON.stringify(baseline.columns)},
  "ioc": {
${block(codes.ioc)}
  },
  "withdrawn": {
${block(codes.withdrawn)}
  }
}
`;
  // Keep the last meaningful comparison when the same dump is applied twice.
  if (codesFile.path !== path || changed.length > 0) {
    const report = [
      "# Wikidata IOC and withdrawn-code changes",
      "",
      `Compared \`${codesFile.path}\` with Wikimedia's ${dump.read} [multistream dump](${dump.source}) (CC0). The original withdrawn item IDs are retained.`,
      "",
      `Wikidata の ${dump.read} のマルチストリームダンプ（CC0）との比較です。廃止コードの項目 ID は引き継いでいます。`,
      "",
      "## Changed values / 変更された値",
      "",
      ...(changed.length === 0 ? ["None. / なし。"] : changed),
      "",
      "## Values retained from the previous snapshot / 以前のスナップショットから引き継いだ値",
      "",
      ...(retained.length === 0 ? ["None. / なし。"] : sorted(retained).map((entry) => `- ${entry}`)),
      "",
    ];
    writeFileSync(join(ROOT, "docs", "wikidata-codes-dump-diff.md"), report.join("\n"));
  }
  writeFileSync(join(SOURCES_DIR, path), text);
  writeManifest(recordFile({ files: manifest.files.filter((file) => file.path !== codesFile.path) }, {
    path,
    url: dump.source,
    read: dump.read,
    sha256: sha256(text),
    note: `Wikidata IOC (P984) and ISO 3166-3 (P773) data, with ranks and qualifiers, read from the dated multistream dump using ${dump.index} (CC0)`,
  }));
  if (codesFile.path !== path) unlinkSync(join(SOURCES_DIR, codesFile.path));
  console.log(`Wrote data-sources/${path}: ${changed.length} changed values and ${retained.length} retained entries.`);
};

if (import.meta.main) main();
