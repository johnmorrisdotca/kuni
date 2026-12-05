// The few choices scripts/trivia.ts cannot make from /cities alone when it names each country's largest city by the
// people of the city itself (its city proper). Each is checked when the data is built: an entry whose figure Wikidata
// no longer gives, or whose city kuni no longer has, stops the build, so that it is looked at again.
//
//   - LARGEST_CITY_FIGURES: official population figures used to compare cities on the same date and basis.
//     `wikidata` is the figure it replaces in /cities, or `null` when /cities has none. A `null` population
//     excludes the city from the ranking. Only the figures are taken.
//   - LARGEST_CITY_ELSEWHERE: a country whose largest place is not among kuni's cities of that code (it is placed
//     under another code, or below the 15,000 people every other city has), so that the first of the cities kuni has
//     would be a wrong answer: it has none. `id` is the place's item where kuni has it under another code.
//
// Checked against each country's Wikipedia infobox and the national statistics, 2026-11-17; docs/trivia.md lists
// where the city proper differs from the city an urban area would give.

interface CityFigure {
  /** The figure in /cities, including null. The build stops when it changes. */
  wikidata: number | null;
  /** The city's own people. A null value excludes the city from the ranking. */
  population: number | null;
  date?: string;
  source?: string;
  why: string;
}

const LIECHTENSTEIN_2024 = "Amt für Statistik Liechtenstein, [Statistisches Jahrbuch 2026, table T_2.1_02](https://www.statistikportal.li/statistikportal/publications/101-statistisches-jahrbuch/2026/01/1/101.2026.01.1_01_statistisches-jahrbuch-2026.pdf#page=76) (CC BY 4.0, read 2026-12-05)";

const LARGEST_CITY_FIGURES: Readonly<Record<string, CityFigure>> = {
  Q3818: {
    wikidata: 297000,
    population: 257000,
    date: "2015-07-04",
    source: "the 2015 census of Equatorial Guinea, the city as citypopulation.de (Thomas Brinkhoff) calculates it",
    why: "Malabo, Equatorial Guinea: Wikidata's 297,000 is for 2018 and Bata's 290,000 for 2015; the same source and day give Malabo 257,000.",
  },
  Q1844: {
    wikidata: 5668,
    population: 6032,
    date: "2024-12-31",
    source: LIECHTENSTEIN_2024,
    why: "Vaduz, Liechtenstein: use the permanent resident count for the same date as Schaan's.",
  },
  Q33714985: {
    wikidata: null,
    population: 6287,
    date: "2024-12-31",
    source: LIECHTENSTEIN_2024,
    why: "Schaan, Liechtenstein: /cities lacks a population for the settlement. The permanent resident count for its municipality is the highest in the country.",
  },
};

const LARGEST_CITY_ELSEWHERE: Readonly<Record<string, { place: string; id?: string; why: string }>> = {
  AS: { place: "Tafuna", why: "Tafuna had 7,988 people in 2020, Pago Pago 3,656 in 2010; kuni has only the capital, below 15,000." },
  BM: { place: "St. George's", why: "the Town of St. George is larger than the City of Hamilton; kuni has only the capital, below 15,000." },
  CC: { place: "Home Island", why: "most of the islands' 593 people live on Home Island, 147 on West Island; kuni has only the capital." },
  FM: { place: "Weno", why: "Weno, in Chuuk, is larger than Palikir; kuni has neither it nor the other towns below 15,000." },
  NF: { place: "Burnt Pine", why: "the island's main settlement; kuni has only Kingston, the capital, with no figure." },
  NR: { place: "Denigomodu", why: "the district with the most people; kuni has only Yaren District, the seat of government." },
  SH: { place: "Half Tree Hollow", why: "the settlement with the most people, larger than Jamestown; kuni has only the capital." },
  SM: { place: "Dogana", why: "Dogana, in Serravalle, had about 7,000 people, the City of San Marino 3,997; kuni has only the capital." },
  SX: { place: "Lower Prince's Quarter", why: "the largest district, larger than Philipsburg; kuni has only the capital." },
};

export { LARGEST_CITY_ELSEWHERE, LARGEST_CITY_FIGURES };
export type { CityFigure };
