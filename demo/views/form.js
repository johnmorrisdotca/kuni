// The form view: <kuni-picker> in a form, in English or Japanese, with a box that turns what somebody typed ("UK", にほん) into the country.
// What the form would send is shown as it changes; "Copy the code" gives the same picker for plain HTML and four frameworks, and the lists download as CSV, JSON or text.
import "../dist/picker-define.js";
import { countries, country, countryByName } from "../dist/index.js";
import { loadSubdivisions } from "../dist/load.js";
import { $, copyButton, downloads, el, helpRow, ja, say } from "../shared.js";

const state = { country: "JP", region: "JP-13", city: "", lang: "en", code: "html", list: [] };
let asking = 0;

const DEFINE = 'import "@johnmorrisdotca/kuni/picker/define";';
const CODE = {
  html: ["HTML", (tag) => `<script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kuni@1/dist/picker-define.js"></script>\n<form>\n  ${tag}\n  <button>Send</button>\n</form>`],
  react: ["React", (tag) => `${DEFINE}\n\nexport function Address() {\n  return <form>${tag.replace("></kuni-picker>", " />")}</form>;\n}`],
  vue: ["Vue", (tag) => `<script setup>\n${DEFINE}\n// vite.config: vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("kuni-") } } })\n</script>\n\n<template>\n  <form>${tag}</form>\n</template>`],
  svelte: ["Svelte", (tag) => `<script>\n  ${DEFINE}\n</script>\n\n<form>${tag}</form>`],
  angular: ["Angular", (tag) => `import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";\n${DEFINE}\n\n@Component({\n  selector: "app-address",\n  schemas: [CUSTOM_ELEMENTS_SCHEMA],\n  template: \`<form>${tag}</form>\`,\n})\nexport class AddressComponent {}`],
};

/** The picker's tag with the choice shown as its stored values. */
export const snippet = (kind, { country: code, region, city, lang }) => {
  const values = [["country", code], ["state", region], ["city", city.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/`/g, "&#96;").replace(/\$/g, "&#36;")], ["lang", lang === "ja" ? "ja" : ""]];
  return CODE[kind][1](`<kuni-picker${values.map(([name, value]) => (value === "" ? "" : ` ${name}="${value}"`)).join("")}></kuni-picker>`);
};

async function loadRegions() {
  asking += 1;
  const ask = asking;
  const list = state.country === "" ? [] : ((await loadSubdivisions(state.country)) ?? []).filter((one) => one.level === 1);
  if (ask === asking) state.list = list;
}

function show() {
  const picker = $("form-picker");
  const { country: code, state: region, city } = picker.value;
  if (code !== state.country) {
    state.country = code;
    loadRegions();
  }
  Object.assign(state, { region, city });
  $("form-output").textContent = JSON.stringify(Object.fromEntries(new FormData($("form-widget"))), null, 2);
  $("form-snippet").textContent = snippet(state.code, state);
}

const choices = (id, label, options, chosen, choose) =>
  el(
    "div",
    { class: "fam-seg", role: "group", "aria-label": label, "data-testid": id },
    options.map(([value, text]) => el("button", { type: "button", "data-value": value, "aria-pressed": String(chosen === value), onclick: () => choose(value) }, text)),
  );

export function render(asked) {
  if (asked !== undefined && country(asked) !== null && country(asked).alpha2 !== state.country) Object.assign(state, { country: country(asked).alpha2, region: "", city: "" });
  const picker = el("kuni-picker", { id: "form-picker", "data-testid": "form-picker", lang: state.lang, country: state.country, state: state.region, city: state.city });
  for (const type of ["change", "input", "kuni-load"]) picker.addEventListener(type, show);
  const typed = el("input", {
    id: "form-typed",
    class: "fam-field",
    type: "text",
    autocomplete: "off",
    spellcheck: "false",
    "data-testid": "form-typed",
    oninput: () => {
      const found = countryByName(typed.value);
      $("form-typed-answer").textContent = typed.value.trim() === "" ? "" : found === null ? say("form_typed_none") : say("form_typed_found", { name: found.name[state.lang], code: found.alpha2 });
      if (found !== null && found.alpha2 !== picker.country) picker.value = { country: found.alpha2 };
    },
  });
  const code = choices("form-code", say("form_code"), Object.entries(CODE).map(([value, [text]]) => [value, text]), state.code, (value) => {
    state.code = value;
    for (const button of code.children) button.setAttribute("aria-pressed", String(button.dataset.value === value));
    $("form-snippet").textContent = snippet(state.code, state);
  });
  const languages = choices("form-lang", say("form_lang"), [["en", "English"], ["ja", "日本語"]], state.lang, (value) => {
    state.lang = value;
    render();
  });
  const guide = `docs/${ja() ? "ja/" : ""}guides/moving-from-country-state-city.html`;

  $("view-form").replaceChildren(
    helpRow("form_lang", el("span", { class: "fam-label" }, say("form_lang")), languages),
    helpRow("form_typed", el("label", { class: "fam-label", for: "form-typed" }, say("form_typed")), typed),
    el("p", { class: "fam-fine", id: "form-typed-answer", "data-testid": "form-typed-answer", "aria-live": "polite" }),
    el("form", { class: "widget fam-felt", id: "form-widget", "data-testid": "form-widget", lang: state.lang, onsubmit: (event) => event.preventDefault() }, picker),
    el("p", { class: "fam-fine" }, el("a", { href: guide, "data-testid": "form-guide" }, say("form_moving"))),
    el("h3", { class: "sub" }, say("form_submits")),
    el("pre", { id: "form-output", "data-testid": "form-output", "aria-live": "polite" }),
    el("div", { class: "fam-actions" }, el("h3", { class: "sub" }, say("form_code")), copyButton(() => $("form-snippet").textContent, "form-copy", "copy_code")),
    code,
    el("pre", { id: "form-snippet", class: "snippet", "data-testid": "form-snippet" }),
    el("h3", { class: "sub" }, say("form_lists")),
    el("p", { class: "fam-fine" }, say("form_lists_countries")),
    downloads("kuni-countries-names", () => countries({ order: state.lang }).map((one) => ({ code: one.alpha2, en: one.name.en, ja: one.name.ja })), () => ["code", "en", "ja"], "form-downloads-countries", "country_names"),
    el("p", { class: "fam-fine" }, say("form_lists_regions")),
    downloads(() => `kuni-${state.country.toLowerCase()}-regions`, () => state.list.map((one) => ({ code: one.code, en: one.name.en, ja: one.name.ja, type: one.type })), () => ["code", "en", "ja", "type"], "form-downloads-regions", "subdivisions"),
  );
  loadRegions();
  show();
}
