// The first term in each locale is its display name. The rest are alternate search terms.
const TAG_LANGUAGES = ["en", "ja", "fr", "es", "de", "zh-Hans", "zh-Hant", "ko", "pt", "ar", "ru"] as const;
type TagLanguage = (typeof TAG_LANGUAGES)[number];

type LocalTerms = Record<TagLanguage, readonly [string, string, ...string[]]>;

const define = <Id extends string>(id: Id, reading: string, terms: LocalTerms, parent?: "island" | "subdivision" | "city" | "grouping") => {
  const names = Object.fromEntries(TAG_LANGUAGES.map((lang) => [lang, terms[lang][0]])) as Record<TagLanguage, string>;
  const search = Object.fromEntries(TAG_LANGUAGES.map((lang) => [lang, Object.freeze(terms[lang].slice(1))])) as Record<TagLanguage, readonly string[]>;
  return Object.freeze({ id, ...names, reading, parent, search: Object.freeze(search) });
};

/** Place kinds, with display names, Japanese readings and search terms in all catalogue languages.
 *
 * @example
 * ```ts
 * import { TAGS } from "@johnmorrisdotca/kuni/places";
 * console.log(TAGS.find((tag) => tag.id === "city")?.en); // "City"
 * ```
 */
const TAGS = Object.freeze([
  define("country", "くに", {
    en: ["Country", "countries", "nations"], ja: ["国", "国家", "こっか"],
    fr: ["Pays", "nations"], es: ["País", "países"], de: ["Land", "Länder"],
    "zh-Hans": ["国家", "国度"], "zh-Hant": ["國家", "國度"], ko: ["국가", "나라"],
    pt: ["País", "países"], ar: ["دولة", "دول"], ru: ["Страна", "страны"],
  }),
  define("territory", "りょうど", {
    en: ["Territory", "territories", "dependencies"], ja: ["領土", "属領", "ぞくりょう"],
    fr: ["Territoire", "territoires"], es: ["Territorio", "territorios"], de: ["Territorium", "Territorien"],
    "zh-Hans": ["领土", "属地"], "zh-Hant": ["領土", "屬地"], ko: ["영토", "속령"],
    pt: ["Território", "territórios"], ar: ["إقليم تابع", "أقاليم تابعة"], ru: ["Территория", "зависимые территории"],
  }),
  define("former-country", "むかしのくに", {
    en: ["Former country", "former countries", "withdrawn codes"], ja: ["昔の国", "旧国名", "きゅうこくめい"],
    fr: ["Ancien pays", "anciens pays"], es: ["Antiguo país", "antiguos países"], de: ["Ehemaliges Land", "ehemalige Länder"],
    "zh-Hans": ["旧国家", "历史国家"], "zh-Hant": ["舊國家", "歷史國家"], ko: ["옛 나라", "옛 국가"],
    pt: ["Antigo país", "antigos países"], ar: ["دولة سابقة", "دول سابقة"], ru: ["Бывшая страна", "бывшие страны"],
  }),
  define("reserved-place", "よやくこーどのちいき", {
    en: ["Reserved place", "reserved places", "reserved codes"], ja: ["予約コードの地域", "予約コード"],
    fr: ["Lieu à code réservé", "codes réservés"], es: ["Lugar con código reservado", "códigos reservados"], de: ["Ort mit reserviertem Code", "reservierte Codes"],
    "zh-Hans": ["保留代码地区", "保留代码"], "zh-Hant": ["保留代碼地區", "保留代碼"], ko: ["예약 코드 지역", "예약 코드"],
    pt: ["Local com código reservado", "códigos reservados"], ar: ["مكان برمز محجوز", "رموز محجوزة"], ru: ["Место с зарезервированным кодом", "зарезервированные коды"],
  }),
  define("island", "しま", {
    en: ["Island", "islands", "archipelagos"], ja: ["島", "島々", "諸島", "しょとう"],
    fr: ["Île", "îles", "archipels"], es: ["Isla", "islas", "archipiélagos"], de: ["Insel", "Inseln", "Inselgruppen"],
    "zh-Hans": ["岛", "岛屿", "群岛"], "zh-Hant": ["島", "島嶼", "群島"], ko: ["섬", "군도"],
    pt: ["Ilha", "ilhas", "arquipélagos"], ar: ["جزيرة", "جزر", "أرخبيل"], ru: ["Остров", "острова", "архипелаги"],
  }),
  define("island-country", "しまぐに", {
    en: ["Island country", "island countries", "island nations"], ja: ["島国", "島の国", "しまのくに", "shimaguni"],
    fr: ["Pays insulaire", "pays insulaires"], es: ["País insular", "países insulares"], de: ["Inselstaat", "Inselstaaten"],
    "zh-Hans": ["岛国", "岛屿国家"], "zh-Hant": ["島國", "島嶼國家"], ko: ["섬나라", "도서 국가"],
    pt: ["País insular", "países insulares"], ar: ["دولة جزرية", "دول جزرية"], ru: ["Островная страна", "островные государства"],
  }, "island"),
  define("landlocked", "ないりくこく", {
    en: ["Landlocked country", "landlocked countries", "countries without a coast"], ja: ["内陸国", "海のない国", "うみのないくに"],
    fr: ["Pays sans littoral", "pays enclavé"], es: ["País sin litoral", "países sin litoral"], de: ["Binnenstaat", "Binnenstaaten"],
    "zh-Hans": ["内陆国", "内陆国家"], "zh-Hant": ["內陸國", "內陸國家"], ko: ["내륙국", "내륙 국가"],
    pt: ["País sem litoral", "países sem litoral"], ar: ["دولة حبيسة", "دول غير ساحلية"], ru: ["Страна без выхода к морю", "страны без выхода к морю"],
  }),
  define("uninhabited-place", "ひとがすんでいないばしょ", {
    en: ["Uninhabited place", "uninhabited places"], ja: ["人が住んでいない場所", "無人の地域", "むじんのちいき"],
    fr: ["Lieu inhabité", "lieux inhabités"], es: ["Lugar deshabitado", "lugares deshabitados"], de: ["Unbewohnter Ort", "unbewohnte Orte"],
    "zh-Hans": ["无人居住地", "无人区"], "zh-Hant": ["無人居住地", "無人區"], ko: ["무인 지역", "사람이 살지 않는 곳"],
    pt: ["Lugar desabitado", "lugares desabitados"], ar: ["مكان غير مأهول", "أماكن غير مأهولة"], ru: ["Необитаемое место", "необитаемые места"],
  }),
  define("subdivision", "ぎょうせいくかく", {
    en: ["Subdivision", "subdivisions", "administrative divisions"], ja: ["行政区画", "行政区分", "ぎょうせいくぶん"],
    fr: ["Subdivision administrative", "subdivisions administratives"], es: ["División administrativa", "divisiones administrativas"], de: ["Verwaltungseinheit", "Verwaltungseinheiten"],
    "zh-Hans": ["行政区划", "行政区"], "zh-Hant": ["行政區劃", "行政區"], ko: ["행정 구역", "행정구역"],
    pt: ["Divisão administrativa", "divisões administrativas"], ar: ["تقسيم إداري", "تقسيمات إدارية"], ru: ["Административная единица", "административные единицы"],
  }),
  define("region", "ちいき", {
    en: ["Region", "regions"], ja: ["地域", "地方", "ちほう"],
    fr: ["Région", "régions"], es: ["Región", "regiones"], de: ["Region", "Regionen"],
    "zh-Hans": ["地区", "区域"], "zh-Hant": ["地區", "區域"], ko: ["지역", "권역"],
    pt: ["Região", "regiões"], ar: ["منطقة", "مناطق"], ru: ["Регион", "регионы"],
  }),
  define("state", "しゅう", {
    en: ["State", "states", "federal states"], ja: ["州", "連邦の州", "れんぽうのしゅう"],
    fr: ["État fédéré", "états fédérés"], es: ["Estado federado", "estados federados"], de: ["Bundesland", "Bundesländer"],
    "zh-Hans": ["州", "联邦州"], "zh-Hant": ["州", "聯邦州"], ko: ["주", "연방주"],
    pt: ["Estado federado", "estados federados"], ar: ["ولاية", "ولايات"], ru: ["Штат", "штаты"],
  }, "subdivision"),
  define("province", "しょう", {
    en: ["Province", "provinces"], ja: ["省", "行政上の州"],
    fr: ["Province", "provinces"], es: ["Provincia", "provincias"], de: ["Provinz", "Provinzen"],
    "zh-Hans": ["省", "行省"], "zh-Hant": ["省", "行省"], ko: ["도", "행정도"],
    pt: ["Província", "províncias"], ar: ["مقاطعة", "مقاطعات"], ru: ["Провинция", "провинции"],
  }, "subdivision"),
  define("prefecture", "けん", {
    en: ["Prefecture", "prefectures"], ja: ["県", "都道府県", "とどうふけん", "todofuken"],
    fr: ["Préfecture", "préfectures"], es: ["Prefectura", "prefecturas"], de: ["Präfektur", "Präfekturen"],
    "zh-Hans": ["县", "都道府县"], "zh-Hant": ["縣", "都道府縣"], ko: ["현", "도도부현"],
    pt: ["Prefeitura", "prefeituras"], ar: ["محافظة", "محافظات"], ru: ["Префектура", "префектуры"],
  }, "subdivision"),
  define("district", "く", {
    en: ["District", "districts", "counties"], ja: ["区", "行政区", "ぎょうせいく", "郡", "ぐん"],
    fr: ["District", "districts"], es: ["Distrito", "distritos"], de: ["Bezirk", "Bezirke"],
    "zh-Hans": ["区", "行政分区"], "zh-Hant": ["區", "行政分區"], ko: ["구", "자치구"],
    pt: ["Distrito", "distritos"], ar: ["دائرة", "دوائر"], ru: ["Район", "районы"],
  }, "subdivision"),
  define("municipality", "しちょうそん", {
    en: ["Municipality", "municipalities", "communes"], ja: ["市町村", "基礎自治体", "きそじちたい"],
    fr: ["Commune", "communes", "municipalités"], es: ["Municipio", "municipios"], de: ["Gemeinde", "Gemeinden"],
    "zh-Hans": ["市镇", "自治市镇"], "zh-Hant": ["市鎮", "自治市鎮"], ko: ["기초자치단체", "시군구"],
    pt: ["Município", "municípios"], ar: ["بلدية", "بلديات"], ru: ["Муниципалитет", "муниципалитеты"],
  }, "subdivision"),
  define("city", "とし", {
    en: ["City", "cities", "towns"], ja: ["都市", "街", "まち"],
    fr: ["Ville", "villes"], es: ["Ciudad", "ciudades"], de: ["Stadt", "Städte"],
    "zh-Hans": ["城市", "城镇"], "zh-Hant": ["城市", "城鎮"], ko: ["도시", "도시 지역"],
    pt: ["Cidade", "cidades"], ar: ["مدينة", "مدن"], ru: ["Город", "города"],
  }),
  define("national-capital", "しゅと", {
    en: ["National capital", "national capitals", "capital city", "capital cities", "capitals"], ja: ["首都", "国の首都", "くにのしゅと", "shuto"],
    fr: ["Capitale nationale", "capitales", "capitale"], es: ["Capital nacional", "capitales nacionales", "capitales"], de: ["Hauptstadt", "Hauptstädte"],
    "zh-Hans": ["首都", "国都"], "zh-Hant": ["首都", "國都"], ko: ["수도", "나라의 수도"],
    pt: ["Capital nacional", "capitais nacionais", "capitais"], ar: ["عاصمة", "عواصم"], ru: ["Столица государства", "столицы", "столица"],
  }, "city"),
  define("regional-capital", "ちほうのぎょうせいのちゅうしんち", {
    en: ["Regional capital", "regional capitals", "state capitals", "provincial capitals"], ja: ["地方の行政の中心地", "州都", "しゅうと", "県庁所在地", "けんちょうしょざいち"],
    fr: ["Capitale régionale", "chefs-lieux"], es: ["Capital regional", "capitales regionales"], de: ["Regionalhauptstadt", "Landeshauptstädte"],
    "zh-Hans": ["地区首府", "省会"], "zh-Hant": ["地區首府", "省會"], ko: ["지역 수도", "도청 소재지"],
    pt: ["Capital regional", "capitais regionais"], ar: ["عاصمة إقليمية", "عواصم إقليمية"], ru: ["Региональная столица", "административные центры"],
  }, "city"),
  define("grouping", "まとまり", {
    en: ["Grouping", "groupings", "groups of places"], ja: ["まとまり", "地域のくくり", "くくり"],
    fr: ["Groupement", "groupements"], es: ["Agrupación", "agrupaciones"], de: ["Gebietsgruppe", "Gebietsgruppen"],
    "zh-Hans": ["地区分组", "区域组"], "zh-Hant": ["地區分組", "區域組"], ko: ["지역 분류", "지역 그룹"],
    pt: ["Agrupamento", "agrupamentos"], ar: ["مجموعة أماكن", "مجموعات أماكن"], ru: ["Группировка", "группы мест"],
  }),
  define("international-grouping", "こくさいきかん", {
    en: ["International grouping", "international groupings", "international organizations", "international organisations"], ja: ["国際機関", "国際組織", "こくさいそしき"],
    fr: ["Organisation internationale", "organisations internationales"], es: ["Organización internacional", "organizaciones internacionales"], de: ["Internationale Organisation", "internationale Organisationen"],
    "zh-Hans": ["国际组织", "国际机构"], "zh-Hant": ["國際組織", "國際機構"], ko: ["국제기구", "국제 조직"],
    pt: ["Organização internacional", "organizações internacionais"], ar: ["منظمة دولية", "منظمات دولية"], ru: ["Международная организация", "международные организации"],
  }, "grouping"),
]);

/**
 * The vocabulary ID found in a place's tags.
 *
 * @example
 * ```ts
 * import { placeTagsMatching, type PlaceTagId } from "@johnmorrisdotca/kuni/places";
 *
 * const found: readonly PlaceTagId[] = placeTagsMatching("首都");
 * console.log(found[0]); // "national-capital"
 * ```
 */
type PlaceTagId = (typeof TAGS)[number]["id"];

/**
 * A kind of place, with its localized names and search terms.
 *
 * @example
 * ```ts
 * import { TAGS, type PlaceTag } from "@johnmorrisdotca/kuni/places";
 *
 * const capital: PlaceTag = TAGS.find((tag) => tag.id === "national-capital")!;
 * console.log(capital.ja); // "首都"
 * ```
 */
type PlaceTag = Readonly<Record<TagLanguage, string> & {
  id: PlaceTagId;
  reading: string;
  parent?: PlaceTagId;
  search: Readonly<Record<TagLanguage, readonly string[]>>;
}>;

export { TAGS, TAG_LANGUAGES };
export type { PlaceTag, PlaceTagId };
