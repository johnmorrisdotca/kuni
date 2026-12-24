import { VERSION } from "./dist/index.js";
import { KuniCard, KUNI_CARD_FIELDS, KUNI_CARD_OPTION_KEYS, readCardColors } from "./dist/element.js";
import "./dist/element-define.js";
import { KuniPicker } from "./dist/picker.js";
import "./dist/picker-define.js";
import { familyEmbedBuilder, FAMILY_EMBED_BUILDER_WORDS } from "./family-embed-builder.js";
// kazoku-ui's embed panel, the code section the builder fills: defined before the builder mounts.
import "./kazoku-embed-panel.js";
const words = {
  en: {
    ...FAMILY_EMBED_BUILDER_WORDS.en,pageDocs:"Docs",pageApi: "API",
    pitch: "Choose a country or subdivision and its fields, preview the card, and copy the code for your page.",
    name: "Kuni means country in Japanese.",
    nameLink: "About the name",
    foot: "The setup is in the link. No personal data is stored.",
    toGallery: "The country tables",
    makerCard: "A country card",
    makerCardSays: "Names and dated facts from Kuni, flags from Hata, maps from Chizu.",
    copyLink: "Copy a link to this card",
    makerPicker: "A country, state and city picker",
    makerPickerSays: "Three linked fields for a form, with a city that may be typed."
  },
  ja: {
    ...FAMILY_EMBED_BUILDER_WORDS.ja,pageDocs:"ドキュメント",pageApi:"API",
    pitch: "国や行政区画と表示する項目を選び、カードを確認して、ページに埋め込むコードをコピーできます。",
    name: "「国」は英語のcountryに当たる日本語です。",
    nameLink: "名前について",
    foot: "設定はリンクに入ります。個人情報は保存しません。",
    toGallery: "国の一覧",
    makerCard: "国のカード",
    makerCardSays: "国名、年つきの統計値、Hataの旗、Chizuの地図を表示します。",
    copyLink: "このカードへのリンクをコピー",
    makerPicker: "国・州・市の入力欄",
    makerPickerSays: "フォームで使う連動した3つの欄です。市は一覧にない名前も入力できます。"
  },
};
const row = (id, kind, en, ja, extra = {}) => ({ id, kind, group: "card", names: { card: id }, say: { en: { label: en[0], help: en[1] }, ja: { label: ja[0], help: ja[1] } }, ...extra });
const defaultFields = "name codes flag map capital population area currency";
const options = [
  row("code", "text", ["Code", "Country code (JP, JPN or 392), or an ISO subdivision code such as JP-13."], ["国コード", "国のコード（JP、JPN、392など）、またはJP-13などの行政区画のISOコードです。"], { default: "JP" }),
  row("fields", "text", ["Fields", `Names separated by spaces, in the order to show them: ${KUNI_CARD_FIELDS.join(", ")}.`], ["表示する項目", `項目名を表示する順に、空白で区切ります：${KUNI_CARD_FIELDS.join("、")}。`], { default: defaultFields }),
  row("colors", "text", ["Colours per place", "Comma-separated code:hex-colour pairs, for example JP:#2f6b4f or JP-13:#8a3b3b. Unlisted places keep the theme colour."], ["場所ごとの色", "JP:#2f6b4f、JP-13:#8a3b3bのように、地域コードと16進数の色をカンマで区切ります。指定のない場所は配色の色を使います。"]),
  row("capital", "boolean", ["Show capitals", "Show the map's capital markers. The capital text field remains available."], ["首都を表示", "地図に首都の点を表示します。首都の文字の項目はそのまま表示できます。"], { default: true }),
  row("size", "choice", ["Display size", "Small, medium or large cards."], ["表示の大きさ", "小・中・大のカードを選びます。"], { default: "medium", choices: ["small", "medium", "large"] }),
  row("width", "number", ["Width", "The card's width in pixels, fitting a narrower parent."], ["幅", "カードの幅をピクセルで指定します。狭い表示枠にも収まります。"], { range: { min: 100, max: 2000, step: 10 } }),
  row("theme", "choice", ["Theme", "Light, dark or the device's preference."], ["配色", "明るい配色・暗い配色、または端末の設定に合わせます。"], { default: "auto", choices: ["auto", "light", "dark"] }),
  row("lang", "choice", ["Language", "The language of the names and field labels."], ["言語", "名前と項目名の言語です。"], { choices: ["en", "ja"] }),
  row("label", "text", ["Spoken label", "An optional label for a screen reader."], ["読み上げる名前", "スクリーンリーダー用の名前です。指定は任意です。"]),
];
const pick = (id, name, kind, en, ja, extra = {}) => ({ ...row(id, kind, en, ja, extra), group: "picker", names: { picker: name } });
options.push(
  pick("country", "country", "text", ["Country", "The country chosen at the start, such as CA."], ["国", "最初に選んでおく国です（CAなど）。"]),
  pick("state", "state", "text", ["State", "A saved state or province code, such as CA-ON."], ["州", "保存してある州や県のコードです（CA-ONなど）。"]),
  pick("city", "city", "text", ["City", "A saved city or town name."], ["市区町村", "保存してある市区町村の名前です。"]),
  pick("first", "first", "text", ["Countries at the top", "Country codes listed first, such as CA US."], ["上に出す国", "一覧の上に出す国のコードです（CA USなど）。"]),
  pick("countries", "countries", "text", ["Countries allowed", "Only these country codes are offered."], ["選べる国", "ここに書いた国だけを選べます。"]),
  pick("shown", "fields", "text", ["Fields shown", "Any of country, state and city."], ["表示する欄", "country、state、cityから選びます。"], { default: "country state city" }),
  pick("required", "required", "boolean", ["Required", "The form is not sent while a shown field is empty."], ["入力必須", "表示している欄が空のうちは、フォームを送信できません。"], { default: false }),
  pick("disabled", "disabled", "boolean", ["Disabled", "No field can be used."], ["使えなくする", "どの欄も操作できなくします。"], { default: false }),
  pick("countryField", "country-field", "text", ["Country's form name", "The name the form sends the country under."], ["国の送信名", "フォームで国を送るときの名前です。"], { default: "country" }),
  pick("stateField", "state-field", "text", ["State's form name", "The name the form sends the state under."], ["州の送信名", "フォームで州を送るときの名前です。"], { default: "state" }),
  pick("cityField", "city-field", "text", ["City's form name", "The name the form sends the city under."], ["市の送信名", "フォームで市を送るときの名前です。"], { default: "city" }),
  pick("cityIdField", "city-id-field", "text", ["City id's form name", "Also send a listed city's id under this name."], ["市のidの送信名", "一覧にある市のidも、この名前で送ります。"]),
  pick("pickerTheme", "theme", "choice", ["Theme", "Light, dark or the device's preference."], ["配色", "明るい配色・暗い配色、または端末の設定に合わせます。"], { default: "auto", choices: ["auto", "light", "dark"] }),
  pick("pickerLang", "lang", "choice", ["Language", "The language of the names and labels."], ["言語", "名前と項目名の言語です。"], { choices: ["en", "ja"] }),
);
const heights = {};
const key = (settings) => JSON.stringify(settings);
let mounted;
const page = globalThis.familyLanguage({ id: "kuni", words, onChange: () => { docsLink(); mounted?.draw(); } });
const builder = familyEmbedBuilder({ id: "kuni", packageName: "@johnmorrisdotca/kuni", major: VERSION.split(".")[0], site: "https://johnmorrisdotca.github.io/kuni/", title: "Kuni · country card", titleJa: "国のカードの埋め込み", options, groups: { card: { en: "The card", ja: "カードの設定" }, picker: { en: "The picker", ja: "入力欄の設定" } }, credits: ({ lang }) => lang === "ja" ? "国名はUnicode CLDR、データはWikidata（CC0）のものです。" : "Names from Unicode CLDR; facts from Wikidata (CC0).", leftOut: { "options.colors": "The colours control writes colors.", "options.capital": "The capital switch writes capital.", "options.flag": "Host SVG loaders belong to host code; the builder uses Hata on jsDelivr.", "options.map": "Host SVG loaders belong to host code; the builder uses Chizu on jsDelivr." }, makers: { card: { names: "card", element: "card", tag: "kuni-card", embed: "embed/", required: ["code"], description: "makerCardSays", formats: ["element", "iframe", "module", "react", "vue", "svelte", "angular", "html", "url"], width: 600, height: (settings) => heights[key(settings)] ?? ({ small: 700, medium: 800, large: 900 }[settings.size] ?? 800) }, picker: { names: "picker", element: "picker", tag: "kuni-picker", description: "makerPickerSays", formats: ["element", "module", "react", "vue", "svelte", "angular", "html"] } }, code: ({ maker, format, settings }) => {
  if (maker === "picker") return undefined;
  if (readCardColors(settings.colors ?? null) === null) return null;
  if (String(settings.fields ?? defaultFields).split(/[\s,]+/).filter(Boolean).some((field) => !KUNI_CARD_FIELDS.includes(field))) return null;
  if ((format === "iframe" || format === "url") && settings.lang === undefined) return builder.codeFor(maker, format, options, { ...settings, lang: page.lang });
  return undefined;
} });
// The family builder writes the card's import; the picker's is its own entry.
const codeFor = builder.codeFor;
builder.codeFor = (maker, ...rest) => {
  const code = codeFor(maker, ...rest);
  return maker === "picker" ? code?.replaceAll("element-define.js", "picker-define.js").replaceAll("/element/define", "/picker/define") : code;
};
builder.validateCoverage({ card: KuniCard.observedAttributes, options: KUNI_CARD_OPTION_KEYS, picker: KuniPicker.observedAttributes });
mounted = builder.mount({ words, language: () => page, initial: { card: { code: "JP", lang: page.lang }, picker: { first: "CA US", pickerLang: page.lang } }, renderPreview: ({ stage, maker, attrs, settings }) => {
  if (maker === "picker") {
    const picker = globalThis.document.createElement("kuni-picker");
    for (const [name, value] of attrs) picker.setAttribute(name, value);
    stage.append(picker);
    return { destroy() { picker.remove(); } };
  }
  const card = globalThis.document.createElement("kuni-card");
  for (const [name, value] of attrs) card.setAttribute(name, value);
  card.addEventListener("kuni-load", () => { heights[key(settings)] = Math.ceil(card.getBoundingClientRect().height) + 24; mounted?.refreshCode(); });
  stage.append(card);
  return { destroy() { card.remove(); } };
} });

function docsLink() {
  document.querySelector('[data-say="pageDocs"]')?.setAttribute("href", page.lang === "ja" ? "docs/ja/index.html" : "docs/index.html");
  // the panel's docs link, the embed guide in the page's language
  document.getElementById("bld-embed")?.setAttribute("docs-href", page.lang === "ja" ? "docs/ja/guides/country-card-and-embeds.html" : "docs/guides/country-card-and-embeds.html");
}
docsLink();
