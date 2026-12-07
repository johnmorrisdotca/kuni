// Lists every changed row between two pinned facts extracts, with the column
// order from the extracts. Sorting-only changes do not affect the report.
import { readFileSync } from "node:fs";

export interface FactsExtract {
  read: string;
  source: string;
  columns: Record<string, string[]>;
  answers: Record<string, Record<string, unknown[][]>>;
}
const sorted = (keys: string[]): string[] => [...new Set(keys)].sort();
const subtract = (rows: string[], other: string[]): string[] => {
  const remainder = [...other];
  return rows.filter((row) => {
    const index = remainder.indexOf(row);
    if (index < 0) return true;
    remainder.splice(index, 1);
    return false;
  });
};

export const factsChanges = (before: FactsExtract, after: FactsExtract): string => {
  const report = [
    "# Wikidata facts changes / Wikidata の統計・地理データの変更",
    "",
    `Compared the ${before.read} snapshot with the ${after.read} [Wikidata dump](${after.source}) (CC0). Each line lists the removed and added rows for one key, in the specified column order.`,
    "",
    `${after.read} の Wikidata ダンプ（CC0）を、${before.read} のスナップショットと比較しています。各行は、キーごとに削除・追加された行を指定の列順で示します。`,
    "",
  ];

  for (const field of sorted([...Object.keys(before.answers), ...Object.keys(after.answers)])) {
    const old = before.answers[field] ?? {};
    const next = after.answers[field] ?? {};
    const rows: string[] = [];
    for (const key of sorted([...Object.keys(old), ...Object.keys(next)])) {
      const a = (old[key] ?? []).map((row) => JSON.stringify(row));
      const b = (next[key] ?? []).map((row) => JSON.stringify(row));
      const removed = subtract(a, b);
      const added = subtract(b, a);
      if (removed.length === 0 && added.length === 0) continue;
      rows.push(`- ${after.read} ${key} \`[${removed.join(",")}]\` → \`[${added.join(",")}]\``);
    }
    if (rows.length > 0) report.push(`## ${field}`, "", `Columns / 列: ${(after.columns[field] ?? before.columns[field] ?? []).join(", ")}`, "", ...rows, "");
  }
  return report.join("\n").trimEnd();
};

if (import.meta.main) {
  const paths = process.argv.slice(2);
  if (paths.length !== 2) throw new Error("Supply the before and after facts snapshots");
  const [before, after] = paths.map((path) => JSON.parse(readFileSync(path, "utf8")) as FactsExtract) as [FactsExtract, FactsExtract];
  console.log(factsChanges(before, after));
}
