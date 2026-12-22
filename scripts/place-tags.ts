import { TAGS } from "../src/tags.ts";
import type { PlaceTagId } from "../src/tags.ts";
import type { CountryStatus, SubdivisionType } from "../src/types.ts";
import { FACT_GAPS } from "./facts-config.ts";
import type { StatusSnapshot } from "./status.ts";

const parents = new Map<PlaceTagId, PlaceTagId | undefined>(TAGS.map(({ id, parent }) => [id, parent]));

const expandTags = (...tags: PlaceTagId[]): PlaceTagId[] => {
  const expanded = new Set<PlaceTagId>();
  for (const tag of tags) {
    const path = new Set<PlaceTagId>();
    for (let id: PlaceTagId | undefined = tag; id !== undefined; id = parents.get(id)) {
      if (!parents.has(id) || path.has(id)) throw new Error(`Invalid place tag ancestry at ${id}`);
      path.add(id);
      expanded.add(id);
    }
  }
  return [...expanded].sort();
};

// Preserve the sourced type. Closely related kinds can be browsed together, while an unknown kind
// or a kind without a close equivalent stays a subdivision.
const subdivisionKinds: Partial<Record<SubdivisionType, PlaceTagId>> = {
  atoll: "island",
  "autonomous-community": "region",
  "autonomous-region": "region",
  borough: "district",
  "capital-district": "district",
  circuit: "prefecture",
  city: "city",
  "council-area": "district",
  county: "district",
  district: "district",
  island: "island",
  metropolis: "prefecture",
  municipality: "municipality",
  prefecture: "prefecture",
  province: "province",
  region: "region",
  state: "state",
  territory: "territory",
  "unitary-authority": "municipality",
  "urban-prefecture": "prefecture",
};

const subdivisionTags = (type: SubdivisionType): PlaceTagId[] => {
  const kind = subdivisionKinds[type];
  return kind === undefined ? expandTags("subdivision") : expandTags("subdivision", kind);
};

interface CountryTagInput {
  alpha2: string;
  status: CountryStatus;
  sovereign: string | null;
}

const countryTags = (country: CountryTagInput, snapshot: StatusSnapshot, item: string | undefined): PlaceTagId[] => {
  const { alpha2, status, sovereign } = country;
  const classes = new Set((snapshot.classes[alpha2] ?? []).filter((row) => row[0] === item && row[4] !== "deprecated" && row[5] === null).map((row) => row[1]));
  const tags: PlaceTagId[] = [];
  if (status === "territory" || status === "special-region" || sovereign !== null || alpha2 === "EH") tags.push("territory");
  else if (status !== "uninhabited") tags.push("country");
  if (status === "uninhabited") tags.push("uninhabited-place");
  if (classes.has("Q112099")) tags.push("island-country");
  else if ((alpha2 !== "AU" && alpha2 !== "AQ" && Object.hasOwn(FACT_GAPS.borders, alpha2)) || classes.has("Q33837") || classes.has("Q23442")) tags.push("island");
  if (classes.has("Q123480") || classes.has("Q136361597")) tags.push("landlocked");

  return expandTags(...tags);
};

export { countryTags, expandTags, subdivisionTags };
