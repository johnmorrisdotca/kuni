// What the build of /cities is told by hand: names to write or to replace, figures that are wrong, items that are not
// cities, and the limits its rules use (scripts/cities.ts), each with its reason.

import type { PopulationStatement, } from "./cities.ts";

const FLOOR = 15000;
// Japanese names written for this package, each with its reason: a Wikidata label that names another place than the item is.
// A city with one is marked in its row (source bit 8), so that its `source.ja` says "kuni".
const JA_NAMES: Readonly<Record<string, { ja: string; why: string }>> = {
  Q212938: { ja: "東エルサレム", why: "East Jerusalem: Wikidata's Japanese label is エルサレム, which names the whole city; the standard Japanese for the eastern part is 東エルサレム." },
};
// Japanese labels Wikidata gives a city that name another, larger place, each with its reason: dropped, so the city has
// no Japanese name until a right one is found, never one made up here.
const JA_WRONG: Readonly<Record<string, string>> = {
  Q983884: "Várzea Grande, Brazil: labelled マットグロッソ州, the state of Mato Grosso.",
  Q766974: "Qods, Iran: labelled テヘラン州, Tehran province.",
  Q1743479: "Kiryat Tiv'on, Israel: labelled ハイファ地区, the Haifa District.",
  Q14279699: "Jinhe Town, China: labelled 金平ミャオ族ヤオ族タイ族自治県, the Jinping Miao, Yao and Dai Autonomous County.",
  Q2026633: "East Meadow, New York: labelled ニューヨーク市, New York City.",
  Q11060772: "Pingdiquan Town, China: labelled 済寧, Jining.",
  Q10884943: "Ih Toli Gol, China: labelled 玉林, Yulin.",
  Q771214: "Hidalgo del Parral, Mexico: labelled チワワ州, the state of Chihuahua.",
  Q148849: "Żary, Poland: labelled ルブシュ県, the Lubusz Voivodeship.",
  Q105360: "Bor, Russia: labelled ニジニ・ノヴゴロド州, Nizhny Novgorod Oblast.",
  Q1117969: "Laranjal do Jari, Brazil: labelled アマパー州, the state of Amapá.",
  Q288287: "Al-Awamiyah, Saudi Arabia: labelled 東部州, the Eastern Province.",
  Q6315043: "Jurf Al Sakhar, Iraq: labelled バービル県, Babil Governorate.",
  Q1002638: "Rubio, Venezuela: labelled ベネズエラ, the country.",
  Q54154: "Revere, Massachusetts: labelled リビア, Libya.",
  Q482822: "Murray, Utah: labelled マリ, Mali.",
  Q227795: "Cesson-Sévigné, France: labelled イル＝エ＝ヴィレーヌ県, the department of Ille-et-Vilaine.",
};
// Wikidata's human settlements include the areas around cities and the units that hold them. An item that no capital and
// no Natural Earth place stands behind, and whose English label names one of those, is not a city.
const AREA_WORDS = /\b(metropolitan (area|region|municipality|statistical area)|urban (area|agglomeration|region)|agglomeration|conurbation|built-up area|micropolitan)\b/i;
const AREA_UNIT = /\b(Province|County|Prefecture|Governorate|District|district|Regency|Oblast|Department|Municipality)$|^(County|Province|District|Municipality|City) of |^Greater (?!Sudbury$|Napanee$|Noida$)|\s(#|No\. )?\d{1,3}(, \d+)?$/;
// Regions, urban corridors, planned zones and the units round a city under a name of their own: "Metropolitan Toronto",
// "Metro Manila", "Metropolis of Lyon", "Øresund Region", "Kurdistan Region of Iraq", "North East State of Somalia",
// "Podgorica Capital City", "Commune Mutimbuzi", "Sectorul Botanica" (Chișinău), "Front Range Urban Corridor", "Binhai New Area". A name with a comma is a town told
// apart by the region it is in ("Paxtaobod, Andijan Region") and stays.
const AREA_REGION = /^(Metropolitan|Metro) |^(Euro)?[Mm]etropolis of |^Métropole |\sMétropole$|^Canton of |^Commune( of)? |^Sectorul |\bRegional Municipality\b|\bRegion( of [^,]+)?$|\bState of \b|\bCapital City$|\bUrban Corridor$|\bNew Area$/;
// The units below a district in South Asia, Russia, China, Kenya and West Africa, and a few above: "Gazipur Sadar Upazila",
// "Pattan Tehsil", "Porokhovye Municipal Okrug", "Tengyue Subdistrict", "Kangemi Ward", "Bangabari Union", "Yeumbeul
// Arrondissement", "Wrexham County Borough", "Shomron Regional Council". A word alone ("Union", New Jersey) is a town's
// name and stays. Townships are not here: in much of the United States a township is the municipality people live in.
const AREA_SUBUNIT = /\S\s(Upazila|Upazilla|Thana|Tehsil|Tahsil|Taluka|Taluk|Municipal Okrug|Subdistrict|Sub-district|Ward|Union|Arrondissement|County Borough|Regional Council|Commune)$/;
const AREA_NAME = { test: (name: string): boolean => AREA_WORDS.test(name) || AREA_UNIT.test(name) || (!name.includes(",") && (AREA_REGION.test(name) || AREA_SUBUNIT.test(name))) };
// The words that make a name a unit, not a town: at its end, after the name ("Yishui County", "Qatif governorate").
const UNIT_WORD = /\s(County|Subdistrict|Sub-district|Microdistrict|microdistrict|Raion|raion|Governorate|governorate|Territory|Region|region|Area|District|Municipality|municipality|Borough)$/;
// The states where a township is a civil unit of its county with cities inside it, rather than a municipality.
const CIVIL_TOWNSHIP_STATES: ReadonlySet<string> = new Set(["US-IA", "US-IL", "US-IN", "US-KS", "US-MO", "US-ND", "US-NE", "US-SD"]);
// Items that are no city though nothing in their name says so, each with its reason; left out like an area.
// A city's common English name where Wikidata's label is its formal one, with the reason.
const ENGLISH_NAMES: Readonly<Record<string, { en: string; why: string }>> = {
  Q125293: { en: "Puebla", why: "Heroica Puebla de Zaragoza is the formal name; Puebla is the name in English." },
  Q189128: { en: "León", why: "León de Los Aldama is the formal name; León is the name in English." },
  Q209034: { en: "Toluca", why: "Toluca de Lerdo is the formal name; Toluca is the name in English." },
  Q11359606: { en: "Kami-Mizo", why: "上溝 in Sagamihara is read かみみぞ (Kamimizo); Wikidata's English label, Kami-Mizu, misreads 溝." },
  Q1614034: { en: "Centrum (The Hague)", why: "Centre: the centre district of The Hague, named so it is not read as a town called Centre." },
  Q1065035: { en: "Sunshine Coast", why: "Sunshine Coast Region is the council area that is the city, as the City of Gold Coast is Gold Coast's; Wikidata has no item for the city alone." },
};
// A population statement of Wikidata's that is wrong, left out: the item, the figure, and the reason.
const WRONG_POPULATIONS: Readonly<Record<string, { value: number; why: string }>> = {
  Q165995: { value: 750, why: "Malatya, Turkey: a figure of 750 for 2020, the city's being some 400,000; the 2012 figure is used." },
  Q2579193: { value: 450000, why: "Sirajganj, Bangladesh: a round 450,000 for 2020, the district town's; the town has some 170,000 people." },
  Q42763: { value: 1142947, why: "Santiago de los Caballeros, Dominican Republic: an unsourced 1,142,947 for 2017, above both of Santiago Province's later figures (1,074,684 in 2022, 1,000,087 in 2023); the 2010 census figure, 691,262 (one.gob.do), is used." },
  Q3116994: { value: 21660, why: "Gros Islet, Saint Lucia: the Gros Islet Quarter's figure (20,872 in 2010), with no day; the town's own is far smaller." },
};
// A figure above the people of a subdivision the city lies in (of any level, not only the first) is not the city's own:
// a city is part of its subdivision. A city that is the subdivision's capital, or its item, or has its name (Santiago de los
// Caballeros in Santiago Province) may be this much above it, the two being counted by different offices on different days.
const SUBDIVISION_SHARE = 1;
const SUBDIVISION_SHARE_OWN = 1.15;
// The ISO 3166-2 codes an item is named with in the snapshot (P300, or P131 up the chain) that are NOT a subdivision that holds
// it, so that SUBDIVISION_SHARE does not apply to them: the item, its id, the codes, and the reason, from the committed data.
const NOT_INSIDE: Readonly<Record<string, { codes: readonly string[]; why: string }>> = {
  Q3688: { codes: ["MR-13", "MR-14", "MR-15"], why: "Nouakchott, Mauritania: the three regions are the city's own parts (204,881 + 614,465 + 627,415 is its 1,446,761)." },
  Q9347: { codes: ["MV-26"], why: "Malé, Maldives: Kaafu Atoll's 12,166 is of the atoll without the city, which is MV-MLE (133,019, the same figure)." },
  Q25287: { codes: ["SE-N"], why: "Gothenburg, Sweden: Halland County's point is about 120 km from the city, which is the capital of SE-O; the code is a stray one." },
  Q27157: { codes: ["TN-73"], why: "Kebili, Tunisia: the governorate's 180 (2019) is 900 times less than its capital's 163,257; it is no count of the governorate." },
  Q27400: { codes: ["SA-08"], why: "Hafar Al-Batin, Saudi Arabia: SA-08 (Northern Borders, Arar) has its point about 380 km from the city; the code is a stray one." },
  Q3476: { codes: ["IT-AQ"], why: "L'Aquila, Italy: IT-AQ's 28,668 (2024) is less than the city's own 69,558 to 71,026 (ISTAT); the code carries a smaller unit's figure." },
  Q500111: { codes: ["UG-303"], why: "Arua, Uganda: the city's 2024 census figure (UBOS, ubos.org, referenced in the snapshot) counts a different, larger area than the subdivision figure kuni holds; a newer sourced census figure is not held to it." },
  Q1015727: { codes: ["UG-209"], why: "Mbale City, Uganda: the city's 2024 census figure (UBOS, ubos.org, referenced in the snapshot) counts a different, larger area than the subdivision figure kuni holds; a newer sourced census figure is not held to it." },
  Q731039: { codes: ["UG-410"], why: "Mbarara City, Uganda: the city's 2024 census figure (UBOS, ubos.org, referenced in the snapshot) counts a different, larger area than the subdivision figure kuni holds; a newer sourced census figure is not held to it." },
  Q1017154: { codes: ["SO-JH"], why: "Jamame, Somalia: SO-JH's point (Kismayo, 0.43 N 41.6 E) is about 134 km from the city, and its figure is 643 (2008); the code is a stray one." },
  Q15185885: { codes: ["DZ-11"], why: "Arak, Algeria: DZ-11's point (Tamanrasset, 22.79 N 5.52 E) is about 330 km from the city; the code is a stray one." },
  Q2550996: { codes: ["JO-AT"], why: "Tafilah, Jordan: the governorate's 10,000 has no year and is a round figure under its capital's 23,512 (2004)." },
};
// Web sites that publish estimates or models of their own of a city's people (often of the urban area round it), not a
// count: a figure whose every reference is one of them is not the city's own (Kumasi's 3,903,480 and Lobamba's 114,585
// are World Population Review's, Khartoum's 5,345,000 Demographia's). Statistical offices, and sites that copy a census
// (citypopulation.de), are not here.
// IBGE, Brazil's statistics office, as the snapshot names it: ibge.gov.br, ftp.ibge.gov.br, cidades.ibge.gov.br (its estimates) and
// sidra.ibge.gov.br (its census tables). A figure within these shares of the one it replaces (IBGE_CHANGE) is the census of the
// same city; one outside is another area's, and the build stops for it to be looked at.
// A census figure that two different cities of one country have, of this many people or more, is one city's copied to the other
// (Buldon's and Cotabato City's 383,383): both are refused for it, each takes its next figure, and the build log names them.
const SAME_CENSUS_MIN = 100000;
const SAME_CENSUS_KM = 25;
// Of two or more cities with one figure, the one whose own statement before it is within this factor of it (Cotabato City's
// 325,079 of 2020 before 383,383 of 2024, where Buldon's was 39,684) is the city's, and keeps it; if none or several are, all are refused.
const SAME_CENSUS_LEAD = 1.5;
// Cities known to have an identical census figure that is real, read on the offices' own pages: the guard above keeps the figure of
// each. The build stops where an entry no longer matches (an id, the figure or its day is not what the data has now).
interface ConfirmedSameCensus {
  ids: readonly string[];
  value: number;
  day: string;
  sources: readonly { url: string; line: string }[];
  read: string;
}
const SAME_CENSUS_CONFIRMED: Readonly<Record<string, ConfirmedSameCensus>> = {
  cubatao_itanhaem: {
    ids: ["Q817954", "Q983491"],
    value: 112476,
    day: "2022",
    sources: [
      { url: "https://cidades.ibge.gov.br/brasil/sp/cubatao/panorama", line: "População no último censo [2022] 112.476 pessoas (and: População estimada [2026] 114.681 pessoas)" },
      { url: "https://cidades.ibge.gov.br/brasil/sp/itanhaem/panorama", line: "População no último censo [2022] 112.476 pessoas (and: População estimada [2026] 119.274 pessoas)" },
    ],
    read: "2026-11-19",
  },
};
const IBGE_CHANGE = [0.8, 1.25] as const;
const fromIbge = (one: PopulationStatement): boolean => one[4].length > 0 && one[4].every((host) => host === "ibge.gov.br" || host.endsWith(".ibge.gov.br"));
const ESTIMATE_SITES: ReadonlySet<string> = new Set(["worldpopulationreview.com", "demographia.com", "populationstat.com", "macrotrends.net", "worldometers.info", "population.city"]);
// A figure within these shares of a first-level subdivision's figure, of a town that is neither that subdivision nor its
// capital, is the subdivision's: Banikoara's 867,463 is the Alibori department's, Gros Islet's 21,660 the Gros Islet
// Quarter's 20,872. A city that is a subdivision of its own (Prague, Mexico City, Gwangju) is its item, and keeps its
// figure here; SUBDIVISION_SHARE, below, holds it to 115% of that subdivision.
const AREA_SHARE = [0.95, 1.1] as const;
// The classes of land, not towns (scripts/fetch-city-populations.ts asks for them): an atoll, a reef island or an
// archipelago is no town (Tarawa, Kiribati, is the atoll; South Tarawa is the town); an island is none where a capital, or
// a town of its name, stands within 15 km of it (Saint Thomas, in the U.S. Virgin Islands, is the island of Charlotte Amalie).
const ISLAND = "Q23442";
const LAND_KM = 15;
// A subdivision code that is a country of its own: Hong Kong, Macau and Taiwan in China's list; the Caribbean
// Netherlands, Aruba, Curaçao and Sint Maarten in the Netherlands'; Greenland and the Faroes in Denmark's; Puerto Rico,
// Guam and the other territories in the United States'; the overseas departments and collectivities in France's;
// Svalbard and Jan Mayen in Norway's; Åland in Finland's. Wikidata gives their towns the parent's country (P17), so
// without this Dededo, Guam's largest, would be a city of the United States and Guam would list only its capital.
// A Dutch municipality made of several places and named for its region, not a town (Haarlemmermeer, Westland,
// Súdwest-Fryslân): no city; its towns (Hoofddorp, Naaldwijk, Sneek) are cities where the snapshot has them.
const STALE_BEFORE = "1996-01-01";
const MERGED_MUNICIPALITY = "A merged municipality of the Netherlands named for its region, not a town; its towns are cities of their own.";
const SEPARATE_CODES: Readonly<Record<string, string>> = {
  "CN-HK": "HK",
  "CN-MO": "MO",
  "CN-TW": "TW",
  "NL-BQ1": "BQ",
  "NL-BQ2": "BQ",
  "NL-BQ3": "BQ",
  "NL-AW": "AW",
  "NL-CW": "CW",
  "NL-SX": "SX",
  "DK-GL": "GL",
  "DK-FO": "FO",
  "US-AS": "AS",
  "US-GU": "GU",
  "US-MP": "MP",
  "US-PR": "PR",
  "US-UM": "UM",
  "US-VI": "VI",
  "FR-971": "GP",
  "FR-972": "MQ",
  "FR-973": "GF",
  "FR-974": "RE",
  "FR-976": "YT",
  "FR-BL": "BL",
  "FR-MF": "MF",
  "FR-NC": "NC",
  "FR-PF": "PF",
  "FR-PM": "PM",
  "FR-TF": "TF",
  "FR-WF": "WF",
  "NO-21": "SJ",
  "NO-22": "SJ",
  "FI-01": "AX",
};
// Western Sahara (EH) has a code of its own and no subdivisions; Wikidata puts its towns in Morocco's regions of
// Laâyoune-Sakia El Hamra (MA-11) and Dakhla-Oued Ed-Dahab (MA-12). Those regions reach north of the territory (Tarfaya,
// in Morocco), whose northern border is the parallel of 27°40′ N: a town of the two regions south of it is in EH.
const WESTERN_SAHARA = { codes: new Set(["MA-11", "MA-12"]), north: 27 + 40 / 60 };
const NOT_CITIES: Readonly<Record<string, string>> = {
  Q103927888: "Moro, Papua New Guinea: Wikidata gives it 6,310,129 people, most of the country's; no city there is near that size.",
  Q24697413: "Dagbon, Ghana: a traditional kingdom of the north, with 4,000,000 people and no day; not a city. Its seat is Yendi. Wikidata calls it only a human settlement, so no class can tell.",
  Q23157: "Somerset, England: the county (975,782 people), not a town; its county town is Taunton.",
  Q391980: "The Free Territory of Trieste: a state of 1947 to 1954, not a city; Trieste is Q546.",
  Q36576: "Kiên Giang, Vietnam: the province (キエンザン省), not a town; its capital is Rạch Giá.",
  Q33396: "Quảng Ninh, Vietnam: the province (クアンニン省), not a town; its capital is Hạ Long.",
  Q36903: "Ninh Thuận, Vietnam: the province (ニントゥアン省), not a town; its capital is Phan Rang – Tháp Chàm.",
  Q16632172: "Ennedi-Ouest, Chad: the province (西エネディ州), not a town; its capital is Fada.",
  Q32664319: "München, Germany: a second item for Munich (Q1726), with the 1987 census figure.",
  Q116170766: "Madrid city, Spain: a second item for Madrid (Q2807).",
  Q55893348: "Seville city, Spain: a second item for Seville (Q8717).",
  Q116450968: "Málaga City, Spain: a second item for Málaga (Q8851).",
  Q15897817: "Chongqing Shi, China: a second item for Chongqing (Q11725).",
  Q1480013: "Minneapolis–Saint Paul: the metropolitan area of the two cities, not a city.",
  Q20148959: "San Pedro Zacachimalpa, Mexico: Wikidata gives the village 4,712,999 people, the Puebla area's.",
  Q7568013: "South Mumbai: a part of Mumbai (Q1156), not a city of its own.",
  Q31925679: "Valladolid city, Spain: a second item for Valladolid (Q8356).",
  Q24843784: "Kota Semarang, Indonesia: a second item for Semarang (Q11025).",
  Q1653954: "IJsselmonde, the Netherlands: an island and a region of Rotterdam, not a town.",
  Q7679994: "Tel al-Sultan, Gaza: a refugee camp, its one figure from 2006.",
  Q101084928: "Woodland Kyoto (森の京都), Kyoto Prefecture: a tourism region of several municipalities, not a town.",
  Q3695586: "Kansai Science City (関西文化学術研究都市): a research district across three prefectures, not a town.",
  Q101085474: "Otokuni (乙訓地域), Kyoto Prefecture: a region of three municipalities, not a town.",
  Q110961720: "The castle town of Kagoshima (鹿児島城下): a historic district, not a town of today.",
  Q122394956: "Yakuin 1-chōme to 4-chōme (薬院一丁目から四丁目まで), Fukuoka: a group of city blocks, not a town.",
  Q1635867:
    "Rothera, Antarctica: a research station, the British Antarctic Territory's seat, given that territory's code BQ of 1974-1979, which is now Caribbean Netherlands'.",
  Q9924: MERGED_MUNICIPALITY, // Haarlemmermeer
  Q9978: MERGED_MUNICIPALITY, // Zaanstad
  Q26556: MERGED_MUNICIPALITY, // Westland
  Q104758977: MERGED_MUNICIPALITY, // Dijk en Waard
  Q1473276: MERGED_MUNICIPALITY, // Súdwest-Fryslân
  Q56682979: MERGED_MUNICIPALITY, // Hoeksche Waard
  Q14853527: MERGED_MUNICIPALITY, // Nissewaard
  Q18655255: MERGED_MUNICIPALITY, // Meierijstad
  Q112675: MERGED_MUNICIPALITY, // Leidschendam-Voorburg
  Q106436626: MERGED_MUNICIPALITY, // Voorne aan Zee
  Q10042: MERGED_MUNICIPALITY, // Stichtse Vecht
  Q30011757: MERGED_MUNICIPALITY, // Westerkwartier
  Q1144739: MERGED_MUNICIPALITY, // Lansingerland
  Q23987486: MERGED_MUNICIPALITY, // Midden-Groningen
  Q18335889: MERGED_MUNICIPALITY, // Gooise Meren
  Q29032345: MERGED_MUNICIPALITY, // Vijfheerenlanden
  Q15991891: MERGED_MUNICIPALITY, // Krimpenerwaard
  Q28057171: MERGED_MUNICIPALITY, // Altena
  Q507065: MERGED_MUNICIPALITY, // Smallingerland
  Q281768: MERGED_MUNICIPALITY, // Pijnacker-Nootdorp
  Q2114866: MERGED_MUNICIPALITY, // De Fryske Marren
  Q30142059: MERGED_MUNICIPALITY, // West Betuwe
  Q933459: MERGED_MUNICIPALITY, // Goeree-Overflakkee
  Q10043: MERGED_MUNICIPALITY, // Utrechtse Heuvelrug
  Q9936: MERGED_MUNICIPALITY, // Hollands Kroon
  Q600871: MERGED_MUNICIPALITY, // Overbetuwe
  Q27959423: MERGED_MUNICIPALITY, // Het Hogeland
  Q69262: MERGED_MUNICIPALITY, // Noordoostpolder
  Q952939: MERGED_MUNICIPALITY, // Lingewaard
  Q27526271: MERGED_MUNICIPALITY, // Waadhoeke
  Q9785: MERGED_MUNICIPALITY, // Peel en Maas
  Q29509979: MERGED_MUNICIPALITY, // Noardeast-Fryslân
  Q97055892: MERGED_MUNICIPALITY, // Eemsdelta
  Q228673: MERGED_MUNICIPALITY, // Zuidplas
  Q10036: MERGED_MUNICIPALITY, // De Ronde Venen
  Q10022: MERGED_MUNICIPALITY, // Steenwijkerland
  Q42115473: MERGED_MUNICIPALITY, // Molenlanden
  Q47104: MERGED_MUNICIPALITY, // Berkelland
  Q843899: MERGED_MUNICIPALITY, // Rheden
  Q10035: MERGED_MUNICIPALITY, // De Bilt
  Q9797: MERGED_MUNICIPALITY, // Horst aan de Maas
  Q9835: MERGED_MUNICIPALITY, // Geldrop-Mierlo
  Q11080: "Jember, Indonesia: the regency, 2.4 million people, most of them outside the town.",
  Q12478970: "Cilacap, Indonesia: the regency, not the town.",
  Q33271: "Đồng Nai, Vietnam: the province (4.4 million people); its city is Biên Hòa (Q19316).",
  Q33408: "Bắc Ninh, Vietnam: the province (3.5 million people); the city is Q33381.",
  Q5998871: "Sinnuris, Egypt: a markaz, a district of the Faiyum governorate, not a town.",
  Q951804: "Dairut, Egypt: a markaz, a district of the Asyut governorate, not a town.",
  Q38249350: "Kutupalong, Bangladesh: a refugee camp, not a city.",
  Q3349044: "Rony, Bangladesh: an upazila (a subdistrict) of Rangpur Division, not a town.",
  Q1022918: "Kowloon Walled City, Hong Kong: demolished in 1993-94; its 1990 figure is a place that no longer stands.",
  Q113131921: "Cheok Ka Village, Macau: a village of Macau, not a city.",
  Q207218: "London Borough of Ealing: a borough of London; Ealing, the town (Q83726), is the borough's seat.",
  Q5351808: "El Paso–Juárez: the area across the border, not a city; El Paso is Q16562.",
  "ne:1159148743": "Natal, Brazil: Natural Earth's second Natal, placed in Amazonas with 980,588 people; the city is Q131620.",
  "ne:1159148899": "Vila Velha, Brazil: Natural Earth's place for the Vitória area, placed in Amapá; the city of Vila Velha is Q334197.",
};

export { FLOOR, JA_NAMES, JA_WRONG, AREA_NAME, UNIT_WORD, CIVIL_TOWNSHIP_STATES, ENGLISH_NAMES, WRONG_POPULATIONS, SUBDIVISION_SHARE, SUBDIVISION_SHARE_OWN, NOT_INSIDE, SAME_CENSUS_MIN, SAME_CENSUS_KM, SAME_CENSUS_LEAD, SAME_CENSUS_CONFIRMED, IBGE_CHANGE, fromIbge, ESTIMATE_SITES, AREA_SHARE, ISLAND, LAND_KM, STALE_BEFORE, SEPARATE_CODES, WESTERN_SAHARA, NOT_CITIES };
export type { ConfirmedSameCensus };
