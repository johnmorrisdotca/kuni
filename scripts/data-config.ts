// What scripts/build-data.ts needs that no source gives: the few tables written by hand for this package.
// Everything here is MIT, written for kuni. Every Japanese string in this file is hand-written and is listed
// for review by a native reader before a release (see the README's Languages section).

// Other names people type for a country, beyond CLDR's own names, short names and variants. The English
// list started as itsutsu.com's profile-form aliases (the spellings its members had actually typed); an
// alias that folds to a name the country already has is dropped by the build, and one that would point at
// two countries stops it.
const COUNTRY_ALIASES: Record<string, string[]> = {
  AE: ["UAE"],
  BN: ["Brunei"],
  BO: ["Bolivia"],
  CI: ["Ivory Coast"],
  CV: ["Cape Verde"],
  CZ: ["Czech Republic", "Czechia"],
  GB: ["UK", "United Kingdom", "Great Britain", "Britain", "England", "Scotland", "Wales", "Northern Ireland", "英国"],
  HK: ["Hong Kong"],
  KP: ["North Korea"],
  KR: ["South Korea"],
  LA: ["Laos"],
  MD: ["Moldova"],
  MM: ["Burma"],
  MO: ["Macau"],
  NL: ["Holland", "The Netherlands"],
  PS: ["Palestine"],
  RU: ["Russia"],
  SY: ["Syria"],
  SZ: ["Swaziland"],
  TL: ["East Timor"],
  TR: ["Turkey"],
  TW: ["Taiwan"],
  TZ: ["Tanzania"],
  US: ["USA", "U.S.", "U.S.A.", "America", "United States of America", "米国"],
  VA: ["Vatican City"],
  VE: ["Venezuela"],
  VN: ["Vietnam", "Viet Nam"],
  AU: ["豪州"],
};

// Readings, in hiragana, for names written with kanji where Wikidata does not give one for the same name.
// Japan's 47 prefectures take theirs from Wikidata's kana name (P1814), and Hokkaido, which has none there,
// from here, and Fukuoka, which has two there (the second in historical kana). A country's reading is its CLDR Japanese name read aloud, so that a list can be put in
// Japanese order; brackets and the middle dot are left out of the reading.
const READING_FILLS: Record<string, string> = {
  "JP-01": "ほっかいどう",
  "JP-40": "ふくおかけん",
  AE: "あらぶしゅちょうこくれんぽう",
  AQ: "なんきょく",
  AS: "べいりょうさもあ",
  AX: "おーらんどしょとう",
  BQ: "おらんだりょうかりぶ",
  BV: "ぶーべとう",
  CC: "ここすきーりんぐしょとう",
  CD: "こんごみんしゅきょうわこくきんしゃさ",
  CF: "ちゅうおうあふりかきょうわこく",
  CG: "こんごきょうわこくぶらざびる",
  CK: "くっくしょとう",
  CN: "ちゅうごく",
  CX: "くりすますとう",
  DM: "どみにかこく",
  DO: "どみにかきょうわこく",
  EH: "にしさはら",
  FK: "ふぉーくらんどしょとう",
  FM: "みくろねしあれんぽう",
  FO: "ふぇろーしょとう",
  GF: "ふつりょうぎあな",
  GQ: "せきどうぎにあ",
  GS: "さうすじょーじあさうすさんどうぃっちしょとう",
  HK: "ちゅうかじんみんきょうわこくほんこんとくべつぎょうせいく",
  HM: "はーどとうまくどなるどしょとう",
  IM: "まんとう",
  IO: "えいりょういんどようちいき",
  JP: "にほん",
  KP: "きたちょうせん",
  KR: "かんこく",
  KY: "けいまんしょとう",
  MH: "まーしゃるしょとう",
  MK: "きたまけどにあ",
  MO: "ちゅうかじんみんきょうわこくまかおとくべつぎょうせいく",
  MP: "きたまりあなしょとう",
  NF: "のーふぉーくとう",
  PF: "ふつりょうぽりねしあ",
  PM: "さんぴえーるとうみくろんとう",
  PN: "ぴとけあんしょとう",
  PS: "ぱれすちなじちく",
  SB: "そろもんしょとう",
  SJ: "すばーるばるしょとうやんまいえんとう",
  SS: "みなみすーだん",
  TC: "たーくすかいこすしょとう",
  TF: "ふつりょうきょくなんしょとう",
  TL: "ひがしてぃもーる",
  TW: "たいわん",
  UM: "がっしゅうこくりょうゆうしょうりとう",
  US: "あめりかがっしゅうこく",
  VA: "ばちかんしこく",
  VC: "せんとびんせんとおよびぐれなでぃーんしょとう",
  VG: "えいりょうゔぁーじんしょとう",
  VI: "べいりょうゔぁーじんしょとう",
  ZA: "みなみあふりか",
};

// Japan's prefectures are told apart by the last character of their name, which is what the four kinds are:
// 都 (Tokyo), 道 (Hokkaido), 府 (Osaka and Kyoto) and 県 (the other 43).
const JP_TYPE_BY_SUFFIX: Record<string, string> = {
  都: "metropolis",
  道: "circuit",
  府: "urban-prefecture",
  県: "prefecture",
};

// The words a Japanese subdivision name can end in that say what kind of place it is. The build gives a
// (country, type) pair a Japanese word only when every name of that pair ends in the same one of these;
// otherwise the word is null. Longest first, so 自治州 is found before 州.
const JA_TYPE_WORDS: string[] = [
  "特別行政区",
  "自治共和国",
  "連邦直轄区",
  "自治管区",
  "自治地域",
  "直轄市",
  "特別市",
  "広域市",
  "特別区",
  "地域圏",
  "自治州",
  "自治区",
  "連邦区",
  "首都区",
  "共和国",
  "準州",
  "教区",
  "地方",
  "地区",
  "地域",
  "管区",
  "州",
  "県",
  "省",
  "市",
  "区",
  "郡",
  "都",
  "道",
  "府",
];

// CLDR's Japanese subdivision names sometimes end in a bracket that tells the place from one of the same name
// elsewhere: "セント・ポール (ドミニカ国)", "バリンゴ (カウンティ)", "江原道 (北)". The build takes the bracket off
// when what it holds is the Japanese name of a country (any country's CLDR name, short name or the spellings
// listed below, which CLDR uses in brackets but does not name a country by), one of these direction words, or
// one of these generic words for a kind of place or a county. A bracket holding anything else stays, and the
// test that no shipped name ends in one fails, so that somebody looks at it.
const JA_BRACKET_COUNTRY_NAMES: string[] = ["エル・サルバドル", "マケドニア", "モルドヴァ"];

const JA_BRACKET_WORDS: string[] = ["北", "南", "市", "カウンティ", "カントン", "バラ", "マージーサイド"];

// Japanese names supplied where CLDR's is wrong, out of date, names another place or has a gap.
// The notes give the reason or source. See "For a native reader" in docs/disagreements.md for open questions.
const JA_NAME_OVERRIDES: Record<string, { ja: string; why: string }> = {
  // Japanese government usage for the named administrative units, read 2026-12-05.
  "CG-16": { ja: "ポワント・ノワール県", why: "[Embassy of Japan in the Democratic Republic of the Congo](https://www.rdc.emb-japan.go.jp/files/000187553.pdf#page=3) names the department separately from the city." },
  "IQ-KR": { ja: "クルディスタン地域", why: "[Japan's Ministry of Foreign Affairs](https://www.mofa.go.jp/mofaj/area/iraq/data.html) uses this name for Iraq's Kurdistan Region." },
  "KE-05": { ja: "エルゲヨ・マラクウェト郡", why: "[Embassy of Japan in Kenya](https://www.ke.emb-japan.go.jp/itpr_ja/j-activities.html) uses this name for the county in its report on the governor's visit." },
  "KE-39": { ja: "タイタ・タベタ郡", why: "[Embassy of Japan in Kenya](https://www.ke.emb-japan.go.jp/itpr_ja/j-activities.html) uses this name for the county in its report on a school grant." },
  "KE-41": { ja: "タラカ・ニティ郡", why: "[Embassy of Japan in Kenya](https://www.ke.emb-japan.go.jp/itpr_ja/kusanone2024-2020.html) gives this name alongside Tharaka Nithi County in its grant list." },
  "MV-08": { ja: "ター環礁", why: "[Japan's Ministry of Foreign Affairs](https://www.mofa.go.jp/mofaj/gaiko/oda/shiryo/hyouka/kunibetu/gai/suisan/pdfs/sk11_03_01.pdf#page=12) uses this name for the atoll containing Gaadhiffushi, which the [Maldives government register](https://www.atollsofmaldives.gov.mv/atolls/Kolhumadulu-%28Thaa-Atoll%29/Gaadhiffushi-%28I%29/288) places in Thaa Atoll." },
  "NP-P4": { ja: "ガンダキ州", why: "[Japan's Ministry of Foreign Affairs](https://www.mofa.go.jp/mofaj/gaiko/oda/region/s_asia/nepal/exchange.html) uses this name for Gandaki Province in its ODA records." },
  "SI-023": { ja: "ドムジャレ市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/itpr_ja/11_000001_00497.html) uses this name for its Sakura project partner municipality." },
  "SI-029": { ja: "ゴルニャ・ラドゴナ市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/files/100348845.pdf#page=6) uses this name for the host of the AGRA fair." },
  "SI-036": { ja: "イドリヤ市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/website_jp/Slovenia%20related%20materials/general/Summary%20informaton%20about%20Slovenia%20201611.pdf#page=7) uses this name for the municipality in its account of exchanges with Minamata." },
  "SI-050": { ja: "コペル市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/website_jp/doc/conversation%20topics%20about%20Slovenia.pdf#page=17) uses this name for the municipality." },
  "SI-061": { ja: "リュブリャナ市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/files/100872198.pdf#page=1) uses this name in its report on the mayor." },
  "SI-142": { ja: "ザゴリエ・オブ・サビ市", why: "[Embassy of Japan in Slovenia](https://www.si.emb-japan.go.jp/files/000522442.pdf#page=2) uses this name in its report on the municipal administration director." },
  "VN-43": { ja: "バリア・ブンタウ省", why: "[Japan's Ministry of Foreign Affairs](https://www.mofa.go.jp/mofaj/annai/zaigai/list/kankatsu.html) names the province in its consular district list. See /subdivision-reforms for the 2025 merger." },
  "ZW-BU": { ja: "ブラワヨ州", why: "[Embassy of Japan in Zimbabwe](https://www.zw.emb-japan.go.jp/files/100963975.pdf#page=4) uses this name for the province in its December 2025 report." },
  "MA-04": { ja: "ラバト＝サレ＝ケニトラ地方", why: "ISO gave MA-04 to Rabat-Salé-Kénitra in 2019; CLDR's name is the old Oriental region's, as Wikidata names the new one." },
  "MA-05": { ja: "ベニ・メラル＝ヘニフラ地方", why: "ISO gave MA-05 to Béni Mellal-Khénifra in 2019; CLDR's name is the old Fès-Boulemane region's." },
  "MA-08": { ja: "ドラア＝タフィラルト地方", why: "ISO gave MA-08 to Drâa-Tafilalet in 2019; CLDR's name is the old Grand Casablanca region's." },
  "MA-11": { ja: "アイウン＝サギア・エル・ハムラ地方", why: "Laâyoune-Sakia El Hamra, with アイウン as in this package's LAA (アイウン州); Wikidata's Japanese label, 赤い足の目, is not a name of the place." },
  "TW-CYI": { ja: "嘉義市", why: "ISO's TW-CYI is Chiayi City; CLDR has the city's and the county's names the wrong way round." },
  "TW-CYQ": { ja: "嘉義県", why: "ISO's TW-CYQ is Chiayi County; CLDR has the city's and the county's names the wrong way round." },
  "PH-COM": { ja: "ダバオ・デ・オロ州", why: "Renamed in 2019: Compostela Valley became Davao de Oro; 州 as for the other provinces." },
  "HU-CS": { ja: "チョングラード・チャナード県", why: "Renamed in 2020: Csongrád became Csongrád-Csanád, as Wikidata has it." },
  "NI-AN": { ja: "北カリブ海岸自治地域", why: "Renamed in 2016: the North Atlantic autonomous region became the North Caribbean Coast, as Wikidata has it." },
  "NI-AS": { ja: "南カリブ海岸自治地域", why: "Renamed in 2016: the South Atlantic autonomous region became the South Caribbean Coast, as Wikidata has it." },
  "AG-06": { ja: "セント・ポール教区", why: "A parish (教区), as Wikidata names it; CLDR's bracket names Dominica, not Antigua." },
  "AG-07": { ja: "セント・ピーター教区", why: "A parish (教区), as Wikidata names it; CLDR's bracket names Dominica, not Antigua." },
  "GD-01": { ja: "セント・アンドリュー教区", why: "A parish (教区); CLDR's セント・アンドリューズ is not the form used for the other Eastern Caribbean parishes." },
  "GD-02": { ja: "セント・デイヴィッド教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county) and its bracket names Dominica, not Grenada." },
  "GD-03": { ja: "セント・ジョージ教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county)." },
  "GD-04": { ja: "セント・ジョン教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county) and its bracket names Dominica, not Grenada." },
  "GD-05": { ja: "セント・マーク教区", why: "A parish (教区), as Wikidata names it; CLDR leaves the word off and its bracket names Dominica, not Grenada." },
  "GD-06": { ja: "セント・パトリック教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county)." },
  "VC-02": { ja: "セント・アンドリュー教区", why: "A parish (教区), as the neighbouring islands' parishes are written; CLDR has セント・アンドリューズ." },
  "VC-03": { ja: "セント・デイヴィッド教区", why: "A parish (教区), as the neighbouring islands' parishes are written; CLDR calls it a 郡 (county)." },
  "DM-02": { ja: "セント・アンドリュー教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-03": { ja: "セント・デイヴィッド教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county)." },
  "DM-04": { ja: "セント・ジョージ教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-05": { ja: "セント・ジョン教区", why: "A parish (教区), as Wikidata names it; CLDR calls it a 郡 (county)." },
  "DM-06": { ja: "セント・ジョゼフ教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-07": { ja: "セント・ルーク教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-08": { ja: "セント・マーク教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-09": { ja: "セント・パトリック教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-10": { ja: "セント・ポール教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "DM-11": { ja: "セント・ピーター教区", why: "A parish (教区), as Wikidata names it; CLDR adds a country bracket." },
  "AZ-LA": { ja: "ランカラン", why: "CLDR swaps the city and the district: ISO's AZ-LA is the city of Lankaran." },
  "AZ-LAN": { ja: "ランカラン県", why: "CLDR swaps the city and the district: ISO's AZ-LAN is Lankaran District." },
  "MT-45": { ja: "ヴィクトリア", why: "The name of the town on Gozo; CLDR gives the Maltese Rabat." },
  "MT-06": { ja: "コスピクア", why: "CLDR gives the Maltese name, Bormla; Japanese uses the English-derived コスピクア." },
  "MT-20": { ja: "セングレア", why: "CLDR gives the Maltese name, L-Isla; Japanese uses the English-derived セングレア." },
  "IE-LS": { ja: "リーシュ州", why: "Laois is リーシュ in Japanese, as Wikidata also has it; Ireland's counties are written 州." },
  "NG-LA": { ja: "ラゴス州", why: "Lagos is ラゴス in Japanese, as Wikidata also has it, not CLDR's レゴス." },
  "PH-DAV": { ja: "北ダバオ州", why: "Davao del Norte is North Davao: 北ダバオ州." },
  "PH-DIN": { ja: "ディナガット諸島州", why: "CLDR leaves the English word Islands in katakana; 諸島 is the Japanese word." },
  "MA-MOH": { ja: "モハメディア", why: "CLDR names the city with its old name in brackets (Fedhala); the city's name today is Mohammedia." },
  "MK-201": { ja: "ベロヴォ", why: "The country in the bracket is no longer called Macedonia; the bracket is not part of the name." },
  "LU-LU": { ja: "ルクセンブルク郡", why: "Without CLDR's bracket the name would be the country's own; 郡 marks the canton." },
  "DO-25": { ja: "サンティアゴ州", why: "The Dominican Republic's divisions are 州 (provinces), as Wikidata has it; CLDR has 県." },
  "KP-07": { ja: "江原道", why: "North Korea's Kangwon is 江原道; CLDR's bracket (北) is not part of the name." },
  "UA-30": { ja: "キーウ", why: "Japan's government adopted the Ukrainian form Kyiv (キーウ) in 2022." },
  "UA-32": { ja: "キーウ州", why: "Japan's government adopted the Ukrainian form Kyiv (キーウ) in 2022." },
  "UA-51": { ja: "オデーサ州", why: "Japan's government adopted the Ukrainian form Odesa (オデーサ) in 2022." },
  "IN-JK": { ja: "ジャンムー・カシミール連邦直轄領", why: "Not a state since 2019: a union territory (連邦直轄領)." },
  "KR-42": { ja: "江原特別自治道", why: "Renamed in 2023: Gangwon State became Gangwon Special Self-Governing Province." },
  "KR-45": { ja: "全北特別自治道", why: "Renamed in 2024: North Jeolla became Jeonbuk Special Self-Governing Province." },
  "FR-CVL": { ja: "サントル＝ヴァル・ド・ロワール地域圏", why: "Renamed in 2015 from Centre; the full name, with its hyphens as ＝." },
  "LV-067": { ja: "オグレ", why: "Spelled after the Latvian name, as Wikidata does for its city of the same name; CLDR's spelling reads the English." },
  "LV-059": { ja: "マドナ", why: "Spelled after the Latvian name, as Wikidata does for its city of the same name; CLDR's spelling reads the English." },
  "LV-041": { ja: "イェルガヴァ", why: "Spelled after the Latvian name, as Wikidata does for its city of the same name; CLDR's spelling reads the English." },
  "LV-042": { ja: "イェーカブピルス", why: "Spelled after the Latvian name, as Wikidata does for its city of the same name; CLDR's spelling reads the English." },
  "LV-058": { ja: "ルザ", why: "Spelled after the Latvian name, as Wikidata does for its city of the same name; CLDR's spelling reads the English." },
};

// Questions a native reader of Japanese should settle, which the build cannot: the name kept is CLDR's, and
// the note says what the doubt is. They are listed in docs/disagreements.md; a code here must be a subdivision.
const JA_OPEN_QUESTIONS: Record<string, string> = {
  "VN-39": "ドンナイ省 (CLDR) or ドンナイ市 (Wikidata): a province, and Wikidata's 市 may come from its city.",
  "KP-01": "平壌 (CLDR) or 平壌市 (Wikidata): whether the city's name wants 市 here, as 東京都 and 大阪市 do.",
  "LV-041": "イェルガヴァ is also the name given to the city of Jelgava (LV-JEL), so a search for it finds two places: should the municipality carry a kind word?",
  "BB-09": "セント・ペーター, while the same saint is セント・ピーター in AG-07 and DM-11: should Barbados match?",
};

// Short names where CLDR has none and its full name reads badly on a map or in a narrow list: a bracket, or the dash
// CLDR uses to tell the two Congos apart. CLDR's own short forms (Hong Kong, 香港, Myanmar) are used where it has them.
const SHORT_NAME_FILLS: Record<string, { en?: string; ja?: string }> = {
  CC: { ja: "ココス諸島" },
  CD: { en: "DR Congo", ja: "コンゴ民主共和国" },
  CG: { en: "Congo", ja: "コンゴ共和国" },
  MM: { ja: "ミャンマー" },
};

// A country's calling code where Wikidata's item gives several that differ and the first is not the country's, or
// gives one with an area written after it that the ITU's code for the country does not have (+61891 for +61).
// The snapshot holds the values of P474 that Wikidata's own ranking returns (the preferred rank, else the normal
// one) and carries no rank of its own, so two values of the same rank cannot be told apart from it. Each entry
// is the code the ITU assigns, read in "List of Recommendation ITU-T E.164 assigned country codes" (Annex to
// ITU Operational Bulletin No. 1114, 15 December 2016, https://www.itu.int/pub/T-SP-E.164D). The build stops on
// a country with several differing values, or a code longer than the ITU's three digits, and no entry here.
const CALLING_CODE_OVERRIDES: Record<string, { calling: string; why: string }> = {
  TR: {
    calling: "+90",
    why: "Wikidata's Q43 lists +36 and +90. The ITU assigns +36 to Hungary and +90 to Turkey.",
  },
  SJ: {
    calling: "+47",
    why: "Wikidata's +4779 is Svalbard's area inside Norway's plan. The ITU lists +47 for Norway and no code of its own for Svalbard.",
  },
  CW: {
    calling: "+599",
    why: "Wikidata's +5999 is an area inside +599. The ITU lists +599 for Curaçao, note c: shared between Curaçao and Bonaire, Sint Eustatius and Saba.",
  },
  CC: {
    calling: "+61",
    why: "Wikidata's +61891 is an area inside Australia's plan. The ITU lists +61 for Australia, note i: including Christmas Island and Cocos (Keeling) Islands.",
  },
  NF: {
    calling: "+672",
    why: "Wikidata's +6723 is an area inside +672. The ITU lists +672 for the Australian External Territories, note g: including the Australian Antarctic Territory and Norfolk Island.",
  },
  SH: {
    calling: "+290",
    why: "Wikidata's Q192184 lists +247, +27 and +290. The ITU's note a: Ascension uses +247, Saint Helena and Tristan da Cunha +290; +27 is South Africa's.",
  },
};

// English subdivision names where CLDR's is wrong: cut short, an adjective where a name is wanted, out of date, a
// city's and a county's names swapped, or its letters stripped of their marks. Found by checking every English name
// against Wikidata's English label (scripts/en-names.ts lists the patterns), each one read and decided here.
// keepCldr: CLDR's own English name stays a search alias of the subdivision (Subdivision.aliases).
const EN_NAME_OVERRIDES: Record<string, { en: string; why: string; keepCldr?: boolean }> = {
  "GB-PTE": { en: "Peterborough", why: "CLDR cuts the name short at -borough." },
  "NZ-MBH": { en: "Marlborough", why: "CLDR cuts the name short at -borough." },
  "TW-CYI": { en: "Chiayi City", why: "ISO's TW-CYI is the city; CLDR gives it the county's name." },
  "TW-CYQ": { en: "Chiayi County", why: "ISO's TW-CYQ is the county; CLDR gives it the city's name." },
  "CO-DC": { en: "Bogotá", why: "ISO names it Distrito Capital de Bogotá; CLDR's Capital District leaves out the city." },
  "PH-COM": { en: "Davao de Oro", why: "Renamed in 2019 from Compostela Valley." },
  "HU-CS": { en: "Csongrád-Csanád", why: "Renamed in 2020 from Csongrád." },
  "NI-AN": { en: "North Caribbean Coast", why: "Renamed in 2016 from North Atlantic (Atlántico Norte); ISO's name is Costa Caribe Norte." },
  "NI-AS": { en: "South Caribbean Coast", why: "Renamed in 2016 from South Atlantic (Atlántico Sur); ISO's name is Costa Caribe Sur." },
  "RU-AL": { en: "Altai Republic", why: "CLDR's Altai cannot be told from Altai Krai (RU-ALT)." },
  "RU-BU": { en: "Buryatia", why: "CLDR gives the adjective, Buryat." },
  "RU-CE": { en: "Chechnya", why: "CLDR gives the adjective, Chechen." },
  "RU-CU": { en: "Chuvashia", why: "CLDR gives the adjective, Chuvash." },
  "RU-KB": { en: "Kabardino-Balkaria", why: "CLDR gives the adjective, Kabardino-Balkar." },
  "RU-KC": { en: "Karachay-Cherkessia", why: "CLDR gives the adjective, Karachay-Cherkess." },
  "RU-KO": { en: "Komi Republic", why: "CLDR gives the people's name, Komi, alone." },
  "RU-UD": { en: "Udmurtia", why: "CLDR gives the adjective, Udmurt." },
  "VN-CT": { en: "Cần Thơ", why: "CLDR strips its marks; the other provinces keep theirs." },
  "BD-A": { en: "Barisal Division", why: "The division, named as the other seven are; CLDR gives the division's name to the district BD-06." },
  "BD-06": { en: "Barisal District", why: "ISO's BD-06 is the district; CLDR gives it the division's name." },
  "MA-01": { en: "Tangier-Tetouan-Al Hoceima", why: "ISO gave MA-01 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-02": { en: "Oriental", why: "ISO gave MA-02 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-03": { en: "Fès-Meknès", why: "ISO gave MA-03 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-04": { en: "Rabat-Salé-Kénitra", why: "ISO gave MA-04 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-05": { en: "Béni Mellal-Khénifra", why: "ISO gave MA-05 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-06": { en: "Casablanca-Settat", why: "ISO gave MA-06 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-07": { en: "Marrakesh-Safi", why: "ISO gave MA-07 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-08": { en: "Drâa-Tafilalet", why: "ISO gave MA-08 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-09": { en: "Souss-Massa", why: "ISO gave MA-09 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-10": { en: "Guelmim-Oued Noun", why: "ISO gave MA-10 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-11": { en: "Laâyoune-Sakia El Hamra", why: "ISO gave MA-11 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "MA-12": { en: "Dakhla-Oued Ed-Dahab", why: "ISO gave MA-12 to a new region in 2019; CLDR still names the region of 1997 that had the code." },
  "UA-05": { en: "Vinnytsia Oblast", keepCldr: true, why: "Wikidata English label of Q166709, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-07": { en: "Volyn Oblast", keepCldr: true, why: "Wikidata English label of Q167859, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-09": { en: "Luhansk Oblast", keepCldr: true, why: "Wikidata English label of Q171965, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-12": { en: "Dnipropetrovsk Oblast", keepCldr: true, why: "Wikidata English label of Q170672, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-14": { en: "Donetsk Oblast", keepCldr: true, why: "Wikidata English label of Q2012050, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-18": { en: "Zhytomyr Oblast", keepCldr: true, why: "Wikidata English label of Q40637, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-21": { en: "Zakarpattia Oblast", keepCldr: true, why: "Wikidata English label of Q170213, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-23": { en: "Zaporizhzhia Oblast", keepCldr: true, why: "Wikidata English label of Q171334, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-26": { en: "Ivano-Frankivsk Oblast", keepCldr: true, why: "Wikidata English label of Q178269, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-32": { en: "Kyiv Oblast", keepCldr: true, why: "Wikidata English label of Q170036, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-35": { en: "Kirovohrad Oblast", keepCldr: true, why: "Wikidata English label of Q180981, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-43": { en: "Autonomous Republic of Crimea", keepCldr: true, why: "Wikidata English label of Q756294, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-46": { en: "Lviv Oblast", keepCldr: true, why: "Wikidata English label of Q164193, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-48": { en: "Mykolaiv Oblast", keepCldr: true, why: "Wikidata English label of Q181633, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-51": { en: "Odesa Oblast", keepCldr: true, why: "Wikidata English label of Q171852, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-53": { en: "Poltava Oblast", keepCldr: true, why: "Wikidata English label of Q169501, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-56": { en: "Rivne Oblast", keepCldr: true, why: "Wikidata English label of Q174187, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-59": { en: "Sumy Oblast", keepCldr: true, why: "Wikidata English label of Q170446, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-61": { en: "Ternopil Oblast", keepCldr: true, why: "Wikidata English label of Q173407, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-63": { en: "Kharkiv Oblast", keepCldr: true, why: "Wikidata English label of Q170666, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-65": { en: "Kherson Oblast", keepCldr: true, why: "Wikidata English label of Q163271, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-68": { en: "Khmelnytskyi Oblast", keepCldr: true, why: "Wikidata English label of Q171331, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-71": { en: "Cherkasy Oblast", keepCldr: true, why: "Wikidata English label of Q161808, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "UA-74": { en: "Chernihiv Oblast", keepCldr: true, why: "Wikidata English label of Q167874, snapshot wikidata-facts-2026-11-17.json; CLDR's colloquial form stays a search alias." },
  "IN-CG": { en: "Chhattisgarh", keepCldr: true, why: "Government of Chhattisgarh's own site, https://cgstate.gov.in/, reads \"Official Website Government of Chhattisgarh\"; CLDR's macron form stays a search alias." },
  "IN-DH": { en: "Dadra and Nagar Haveli and Daman and Diu", keepCldr: true, why: "The Administration's site, https://dnh.gov.in/, footer reads \"U.T. Administration of Dadra and Nagar Haveli and Daman and Diu. Government of India\"; CLDR's macron form stays a search alias." },
  "IN-TS": { en: "Telangana", keepCldr: true, why: "Government of Telangana's site, https://www.telangana.gov.in/, reads \"Telangana State Portal\" and \"Copyright © 2015-2024 Government of Telangana.\"; CLDR's macron form stays a search alias." },
};

// English names the checks in scripts/en-names.ts point at and that are right as CLDR has them, each with the reason.
const EN_NAME_ACCEPTED: Record<string, string> = {
  "PL-02": "Lower Silesia is the region's English name; Wikidata's Lower Silesian Voivodeship is its formal title.",
  "PL-22": "Pomerania is the region's English name; Wikidata's Pomeranian Voivodeship is its formal title.",
  "PL-24": "Silesia is the region's English name; Wikidata's Silesian Voivodeship is its formal title.",
  "PL-32": "West Pomerania is the region's English name; Wikidata's West Pomeranian Voivodeship is its formal title.",
  "LA-LM": "Luang Namtha is the usual English spelling; Wikidata's macrons are a romanisation of Lao.",
  "LA-XA": "Sainyabuli is the usual English spelling; Wikidata's macrons are a romanisation of Lao.",
  "BF-KAD": "Kadiogo is the province; Wikidata gives the same name to the region around it (BF-03), which Burkina Faso renamed in 2025 and ISO 3166-2 still calls Centre.",
  "FR-6AE": "Alsace is the usual name of the European Collectivity of Alsace (2021), which covers the old region's land.",
  "FR-OCC": "Occitanie is the region's official name, used in English too; Wikidata's Occitania is the historical region's.",
  "CH-BE": "Bern is the canton's English name; Wikidata's Canton of Berne is its formal title. The second label was a mountain, Kleines Schneehorn, and is not the canton.",
};

// Changes ISO 3166-2 has made that Unicode CLDR 48.2 has not yet taken in: codes withdrawn, and codes added with their
// English names (their Japanese names and kinds come from Wikidata, as for any code CLDR has no Japanese name for).
const CODE_CHANGES: { removed: Record<string, string>; added: Record<string, { en: string; why: string }> } = {
  removed: {
    "NO-30": "Viken was divided again on 1 January 2024 into Østfold, Akershus and Buskerud (NO-31, NO-32, NO-33).",
    "NO-38": "Vestfold og Telemark was divided again on 1 January 2024 into Vestfold and Telemark (NO-39, NO-40).",
    "NO-54": "Troms og Finnmark was divided again on 1 January 2024 into Troms and Finnmark (NO-55, NO-56).",
  },
  added: {
    "NO-31": { en: "Østfold", why: "A county again from 1 January 2024, when Viken was divided." },
    "NO-32": { en: "Akershus", why: "A county again from 1 January 2024, when Viken was divided." },
    "NO-33": { en: "Buskerud", why: "A county again from 1 January 2024, when Viken was divided." },
    "NO-39": { en: "Vestfold", why: "A county again from 1 January 2024, when Vestfold og Telemark was divided." },
    "NO-40": { en: "Telemark", why: "A county again from 1 January 2024, when Vestfold og Telemark was divided." },
    "NO-55": { en: "Troms", why: "A county again from 1 January 2024, when Troms og Finnmark was divided." },
    "NO-56": { en: "Finnmark", why: "A county again from 1 January 2024, when Troms og Finnmark was divided." },
  },
};

// CLDR's retired subdivision codes (its "deprecated" aliases, see formerOf in scripts/build-data.ts) that are not kept,
// each with the reason. The build stops on any other alias whose successor is not a subdivision of this package, and on
// an entry here that is not needed.
const FORMER_NOT_KEPT: Record<string, string> = {
  "CZ-10A": "Its successor CZ-110 (a district of Prague) is below the levels this package carries.",
  "CZ-10B": "Its successor CZ-111 (a district of Prague) is below the levels this package carries.",
  "CZ-10C": "Its successor CZ-112 (a district of Prague) is below the levels this package carries.",
  "CZ-10D": "Its successor CZ-113 (a district of Prague) is below the levels this package carries.",
  "CZ-10E": "Its successor CZ-114 (a district of Prague) is below the levels this package carries.",
  "CZ-10F": "Its successor CZ-115 (a district of Prague) is below the levels this package carries.",
  "CZ-611": "Its successor CZ-663 (a district of Vysočina) is below the levels this package carries.",
  "FR-GUA": "CLDR's successor is the country code GP, and Guadeloupe is a country here, not a subdivision of France.",
  "FR-LRE": "CLDR's successor is the country code RE, and Réunion is a country here, not a subdivision of France.",
  "FR-MAY": "CLDR's successor is the country code YT, and Mayotte is a country here, not a subdivision of France.",
  "FR-H": "CLDR's successor is FR-COR, which ISO 3166-2 has since the collectivity of Corsica, and this package carries Corse as FR-20R.",
};

// Norway's counties whose code kuni has left out because ISO divided them again (CODE_CHANGES.removed), each with the codes
// that took their place: the retired code answers with all of them, and the old name finds them in a search. Written by
// hand from CODE_CHANGES alone; the build checks every entry against its rows: the code is a row of `removed`, whose
// text names each successor, and each successor is a row of `added`. CLDR has no alias for these three, and if it ever
// gives one the same, the two are one entry (a different one stops the build).
const FORMER_FROM_CODE_CHANGES: Record<string, string[]> = {
  "NO-30": ["NO-31", "NO-32", "NO-33"],
  "NO-38": ["NO-39", "NO-40"],
  "NO-54": ["NO-55", "NO-56"],
};

// A successor CLDR writes with a code that ISO 3166-2 does not use, and the code it is: CLDR's alias for Inner Mongolia's
// old number CN-15 is "cnmn", ISO's code for the region is CN-NM (the one this package has).
const FORMER_SUCCESSOR_FIXES: Record<string, Record<string, string>> = {
  "CN-15": { "CN-MN": "CN-NM" },
};

// Wikidata's instance-of (P31) classes, read through their English labels, to a small set of kinds. The
// label's head is matched (the part before " of " or " in ", so "province of Canada" is read as "province"),
// and the first rule that matches wins. Labels that say nothing about administration are left out first.
const TYPE_NOISE = /^(former|historical|capital of|largest|big city|megacity|global city|tourist|financial|port city|border city|human settlement|electoral|cultural region|administrative territorial entity|first-level administrative division|second-level administrative division|disputed territory|exclave|reef island|island$|atoll$)/;

const TYPE_RULES: [RegExp, string][] = [
  [/autonomous communit/, "autonomous-community"],
  [/autonomous (region|okrug|oblast|province|district)/, "autonomous-region"],
  [/special administrative region/, "special-administrative-region"],
  [/city-state|federal city|city of federal|centrally[- ]governed cit|direct-administered municipality|municipality directly/, "city"],
  [/city with (county|powiat) rights|county borough|county-level city|statutory city|city with municipal rights|state city/, "city"],
  [/capital (district|territory|region|city)|federal (district|capital|territory)|national capital/, "capital-district"],
  [/prefecture/, "prefecture"],
  [/voivodeship/, "voivodeship"],
  [/\boblast\b/, "oblast"],
  [/\bkrai\b/, "krai"],
  [/republic/, "republic"],
  [/\bstate\b|federative unit|land of/, "state"],
  [/\bprovinces?\b/, "province"],
  [/\bregion\b|regional unit/, "region"],
  [/\bcounty\b/, "county"],
  [/\bdepartment\b/, "department"],
  [/\bcanton\b/, "canton"],
  [/governorate/, "governorate"],
  [/\bemirate\b/, "emirate"],
  [/\bparish\b/, "parish"],
  [/\bdistrict\b/, "district"],
  [/municipality|\bmunicipal\b|concelho|commune/, "municipality"],
  [/\bborough\b/, "borough"],
  [/council area/, "council-area"],
  [/unitary authority/, "unitary-authority"],
  [/principal area/, "principal-area"],
  [/territory|insular area|dependency|overseas collectivity/, "territory"],
  [/\bdivision\b/, "division"],
  [/\bzone\b/, "zone"],
  [/\bcountry\b/, "country"],
  [/\bcit(?:y|ies)\b|\btown\b/, "city"],
  [/\bquarter\b/, "quarter"],
  [/\batoll\b/, "atoll"],
  [/\bisland/, "island"],
];

// The country-code top-level domain, where it is not the lower-case alpha-2 code. The United Kingdom's
// .gb is delegated but has never been in general use.
const TLD_EXCEPTIONS: Record<string, string> = { GB: "uk" };

// Readings, in hiragana, for the places of Japan neither Wikidata (P1814) nor Japan Post reads: new towns and
// neighbourhoods, by Wikidata id, each with the Japanese name it reads, so a renamed label stops the build rather than
// keep a stale reading.
const CITY_READING_FILLS: Readonly<Record<string, readonly [name: string, reading: string]>> = {
  Q7450095: ["泉北ニュータウン", "せんぼくにゅーたうん"],
  Q11405878: ["千葉ニュータウン", "ちばにゅーたうん"],
  Q11406839: ["千里ニュータウン", "せんりにゅーたうん"],
  Q11407548: ["南千住", "みなみせんじゅ"],
  Q11481947: ["平井", "ひらい"],
  Q11565312: ["滝野川", "たきのがわ"],
  Q11359606: ["上溝", "かみみぞ"],
  Q11635489: ["赤塚", "あかつか"],
  Q11481474: ["常盤", "ときわ"],
  Q11434227: ["芝", "しば"],
  Q3815602: ["登戸", "のぼりと"],
  Q17229558: ["新曽", "にいぞ"],
  Q3108376: ["本郷", "ほんごう"],
  Q11352358: ["一之江", "いちのえ"],
  Q11433925: ["大塚", "おおつか"],
  Q735384: ["下北沢", "しもきたざわ"],
  Q21654254: ["東越谷", "ひがしこしがや"],
  Q24867638: ["宮本", "みやもと"],
  Q7849928: ["津田沼", "つだぬま"],
  Q38276973: ["中丸子", "なかまるこ"],
};

export { CITY_READING_FILLS, SHORT_NAME_FILLS };
export { CALLING_CODE_OVERRIDES, CODE_CHANGES, COUNTRY_ALIASES, EN_NAME_ACCEPTED, EN_NAME_OVERRIDES, FORMER_FROM_CODE_CHANGES, FORMER_NOT_KEPT, FORMER_SUCCESSOR_FIXES, JA_BRACKET_COUNTRY_NAMES, JA_BRACKET_WORDS, JA_NAME_OVERRIDES, JA_OPEN_QUESTIONS, JA_TYPE_WORDS, JP_TYPE_BY_SUFFIX, READING_FILLS, TLD_EXCEPTIONS, TYPE_NOISE, TYPE_RULES };
