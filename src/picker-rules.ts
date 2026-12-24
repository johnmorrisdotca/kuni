// What <kuni-picker> decides without a page: the states it offers, the word it calls them and which city a typed name is.
import type { City } from "./city-rows";
import { fold } from "./fold";
import type { Subdivision } from "./types";

const SUFFIXES = ["州", "県", "省", "郡", "教区", "区", "市", "府", "道"];
const WORDS = { en: "Region", ja: "地域" };

/** The country's own word for its first level: "Province", 州. Japan's four kinds of prefecture are named together. */
export function stateWord(country: string, list: readonly Subdivision[], language: "en" | "ja"): string {
  if (country === "JP") return language === "ja" ? "都道府県" : "Prefecture";
  const counts = new Map<string, number>();
  for (const one of list) if (one.level === 1 && one.type !== null) counts.set(one.type, (counts.get(one.type) ?? 0) + 1);
  const [type, count = 0] = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] ?? [];
  // The United Kingdom's first level is "countries" and South Korea's mostly "cities", which would give a form two fields of one name.
  if (type === undefined || type === "country" || type === "city" || count * 2 <= list.filter((one) => one.level === 1).length) return WORDS[language];
  if (language === "en") return type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, " ");
  const names = list.filter((one) => one.level === 1 && one.type === type).map((one) => one.name.ja);
  return SUFFIXES.find((end) => names.every((name) => name?.endsWith(end))) ?? WORDS.ja;
}

/** The first-level states, sorted for the language, with a stored code of a deeper level kept so that saving a form does not lose it. */
export function statesOf(list: readonly Subdivision[], chosen: string, language: "en" | "ja"): readonly Subdivision[] {
  const shown = list.filter((one) => one.level === 1 || one.code === chosen);
  // Japanese names in kanji have no useful collation, so they stay in code order.
  return language === "ja" ? shown : shown.sort((a, b) => (fold(a.name.en) < fold(b.name.en) ? -1 : 1));
}

const asCode = (wanted: string): string => wanted.trim().toUpperCase().replace(/_/g, "-");

/** With no list to check it against: a full or short code of the country in the form ISO 3166-2 writes, or "". */
export function stateForm(country: string, wanted: string): string {
  const text = asCode(wanted);
  const full = text.includes("-") ? text : `${country}-${text}`;
  return new RegExp(`^${country}-[A-Z0-9]{1,3}$`).test(full) ? full : "";
}

/** A full code ("CA-ON") from a full or short one ("on") that the list holds, or "". */
export function stateCode(list: readonly Subdivision[], wanted: string): string {
  const text = asCode(wanted);
  if (text === "") return "";
  return list.find((one) => one.code === text || one.shortCode === text)?.code ?? "";
}

/** The first-level code a state's cities are filed under. */
export function cityState(list: readonly Subdivision[], code: string): string {
  let one = list.find((each) => each.code === code);
  while (one?.parent !== undefined) {
    const parent: string = one.parent;
    one = list.find((each) => each.shortCode === parent || each.code === parent);
  }
  return one?.code ?? code;
}

// Kept for each city: folding thousands of names again at each letter typed makes the field stutter.
const folded = new WeakMap<City, readonly string[]>();
const namesOf = (city: City): readonly string[] => {
  let names = folded.get(city);
  if (names === undefined) {
    names = [city.name.en, city.name.ja, city.name.jaShort, city.name.native].filter((name) => name !== undefined).map(fold);
    folded.set(city, names);
  }
  return names;
};

/** Up to `limit` cities to suggest, those whose name starts with what was typed first, otherwise the most populous first. */
export function suggestCities(cities: readonly City[], state: string, typed: string, limit = 100): readonly City[] {
  const wanted = fold(typed);
  const starts: City[] = [];
  const holds: City[] = [];
  for (const city of cities) {
    if (state !== "" && city.subdivision !== state) continue;
    if (wanted === "") starts.push(city);
    else {
      const names = namesOf(city);
      if (names.some((name) => name.startsWith(wanted))) starts.push(city);
      else if (names.some((name) => name.includes(wanted))) holds.push(city);
    }
    if (starts.length >= limit) break;
  }
  return [...starts, ...holds].slice(0, limit);
}

/** The listed city a typed name is, or null: never a city of another state, and never a guess between two of a name. */
export function matchCity(cities: readonly City[], state: string, typed: string): City | null {
  const wanted = fold(typed);
  if (wanted === "") return null;
  const found = cities.filter((city) => namesOf(city).includes(wanted));
  if (state === "") return found.length === 1 ? found[0]! : null;
  const inside = found.filter((city) => city.subdivision === state);
  if (inside.length > 0) return inside.length === 1 ? inside[0]! : null;
  const unfiled = found.filter((city) => city.subdivision === null);
  return unfiled.length === 1 ? unfiled[0]! : null;
}
