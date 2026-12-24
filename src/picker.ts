/** Three linked fields, country, state and city, as a form element. Safe to import without a DOM. */
import type { City } from "./city-rows";
import { ElementBase, languageOf, upgradeProperties } from "./element-base";
import { countries, country as countryOf } from "./index";
import { loadSubdivisions } from "./load";
import { cityState, matchCity, stateCode, stateForm, statesOf, stateWord, suggestCities } from "./picker-rules";
import type { Subdivision } from "./types";

/**
 * The picker's fields; the `fields` attribute takes any of them.
 * @example
 * ```ts
 * import { KUNI_PICKER_FIELDS } from "@johnmorrisdotca/kuni/picker";
 * console.log(KUNI_PICKER_FIELDS.join(" ")); // "country state city"
 * ```
 */
export const KUNI_PICKER_FIELDS = ["country", "state", "city"] as const;

/** What the picker holds, and the `detail` of its `change` event with the names added.
 * @example
 * ```ts
 * import type { KuniPickerValue } from "@johnmorrisdotca/kuni/picker";
 * const value: KuniPickerValue = { country: "CA", state: "CA-ON", city: "Toronto", cityId: "Q172" };
 * console.log(value.state); // "CA-ON"
 * ```
 */
export interface KuniPickerValue {
  /** ISO 3166-1 alpha-2, or "". */
  country: string;
  /** ISO 3166-2, or "". */
  state: string;
  /** The city's name as typed or chosen, or "". A town that is not listed is kept. */
  city: string;
  /** The listed city's id, or "" where the name is not one listed city. */
  cityId: string;
}

/** The detail of the `change` event: the value, with the country's and state's names in the picker's language.
 * @example
 * ```ts
 * import type { KuniPickerDetail } from "@johnmorrisdotca/kuni/picker";
 * const read = (event: Event) => (event as CustomEvent<KuniPickerDetail>).detail.countryName;
 * console.log(typeof read); // "function"
 * ```
 */
export interface KuniPickerDetail extends KuniPickerValue {
  /** The country's name, or "". */
  countryName: string;
  /** The state's name, or "". */
  stateName: string;
}

const WORDS = {
  en: { country: "Country", city: "City", choose: "Choose…", loading: "Loading…", hint: "You can type a town that is not listed.", needCountry: "Choose a country.", needState: (word: string) => `Choose the ${word.toLowerCase()}.`, needCity: "Enter a city or town.", failed: "The list could not be loaded. Reload the page to try again." },
  ja: { country: "国", city: "市区町村", choose: "選択してください", loading: "読み込み中…", hint: "一覧にない市区町村も入力できます。", needCountry: "国を選んでください。", needState: (word: string) => `${word}を選んでください。`, needCity: "市区町村を入力してください。", failed: "一覧を読み込めませんでした。ページを再読み込みしてください。" },
};

const codes = (text: string | null): string[] => (text ?? "").split(/[\s,]+/).filter(Boolean).map((code) => code.toUpperCase());
const write = (element: Element, name: string, value: unknown): void => {
  if (value === null || value === undefined || value === false) element.removeAttribute(name);
  else element.setAttribute(name, value === true ? "" : Array.isArray(value) ? value.join(" ") : String(value));
};
const PROPERTIES = ["country", "state", "city", "countries", "first", "fields", "required", "disabled", "theme", "countryField", "stateField", "cityField", "cityIdField", "value"];

/**
 * `<kuni-picker country="CA" state="CA-ON" city="Toronto">`: a country select, the country's states or provinces, and a city field with suggestions that also takes a town it does not list.
 * In a form it submits the country's and state's ISO codes and the city's name, takes part in `required` and `reset`, and fires `change` with a `KuniPickerDetail`.
 * @example
 * ```ts
 * import { KuniPicker, definePicker } from "@johnmorrisdotca/kuni/picker";
 * console.log(typeof KuniPicker); // "function"
 * if (typeof document !== "undefined") {
 *   definePicker();
 *   const picker = document.createElement("kuni-picker");
 *   picker.setAttribute("first", "CA US");
 *   picker.addEventListener("change", (event) => console.log((event as CustomEvent).detail.state));
 *   document.body.append(picker);
 * }
 * ```
 */
export class KuniPicker extends ElementBase {
  static formAssociated = true;
  static get observedAttributes(): readonly string[] { return ["country", "state", "city", "countries", "first", "fields", "required", "disabled", "lang", "theme", "country-field", "state-field", "city-field", "city-id-field"]; }
  #internals: ElementInternals | null = null;
  #value = { country: "", state: "", city: "" };
  #cityId = "";
  #list: readonly Subdivision[] | null = [];
  #cities: readonly City[] | null = null;
  #loadingCities: Promise<void> | null = null;
  #asking = 0;
  // The lists that did not arrive.
  #failed = { states: false, cities: false };
  #formDisabled = false;
  #parts: { boxes: Record<string, HTMLElement>; labels: Record<string, HTMLElement>; country: HTMLSelectElement; state: HTMLSelectElement; city: HTMLInputElement; options: HTMLElement; hint: HTMLElement; status: HTMLElement } | null = null;
  #watcher: MutationObserver | null = null;

  constructor() {
    super();
    this.#internals = this.attachInternals?.() ?? null;
  }

  /** The first country, or with stored values the saved one; setting it also sets what `reset` returns to. */
  get country(): string { return this.#value.country; }
  set country(value: string | null | undefined) { write(this, "country", value); }
  /** The state's ISO 3166-2 code; a short code ("ON") is taken too. */
  get state(): string { return this.#value.state; }
  set state(value: string | null | undefined) { write(this, "state", value); }
  /** The city's name. */
  get city(): string { return this.#value.city; }
  set city(value: string | null | undefined) { write(this, "city", value); }
  /** The listed city's id, or "". */
  get cityId(): string { return this.#cityId; }
  /** The countries offered, as alpha-2 codes; all by default. */
  get countries(): string | null { return this.getAttribute("countries"); }
  set countries(value: string | readonly string[] | null | undefined) { write(this, "countries", value); }
  /** Countries listed at the top, in this order. */
  get first(): string | null { return this.getAttribute("first"); }
  set first(value: string | readonly string[] | null | undefined) { write(this, "first", value); }
  /** The fields shown: "country state city" by default. */
  get fields(): string { return this.getAttribute("fields") ?? KUNI_PICKER_FIELDS.join(" "); }
  set fields(value: string | readonly string[] | null | undefined) { write(this, "fields", value); }
  /** Every shown field must be filled; a country without states asks for none. */
  get required(): boolean { return this.hasAttribute("required"); }
  set required(value: boolean | null | undefined) { write(this, "required", value); }
  /** No field can be used, and the form sends none. */
  get disabled(): boolean { return this.hasAttribute("disabled"); }
  set disabled(value: boolean | null | undefined) { write(this, "disabled", value); }
  /** Light, dark or auto. */
  get theme(): string { return this.getAttribute("theme") ?? "auto"; }
  set theme(value: string | null | undefined) { write(this, "theme", value); }
  /** The name the form sends the country under, "country" by default. */
  get countryField(): string { return this.getAttribute("country-field") ?? "country"; }
  set countryField(value: string | null | undefined) { write(this, "country-field", value); }
  /** The name the form sends the state under, "state" by default. */
  get stateField(): string { return this.getAttribute("state-field") ?? "state"; }
  set stateField(value: string | null | undefined) { write(this, "state-field", value); }
  /** The name the form sends the city under, "city" by default. */
  get cityField(): string { return this.getAttribute("city-field") ?? "city"; }
  set cityField(value: string | null | undefined) { write(this, "city-field", value); }
  /** A name to send the city's id under; the id is not sent without one. */
  get cityIdField(): string | null { return this.getAttribute("city-id-field"); }
  set cityIdField(value: string | null | undefined) { write(this, "city-id-field", value); }
  /** The present choice; setting it leaves what `reset` returns to. */
  get value(): KuniPickerValue { return { ...this.#value, cityId: this.#cityId }; }
  set value(value: Partial<KuniPickerValue> | null | undefined) {
    // Nothing given before the first choice leaves the attributes to fill the picker.
    if ((value ?? null) === null && this.#asking === 0) return;
    void this.#choose(String(value?.country ?? ""), String(value?.state ?? ""), String(value?.city ?? ""));
  }
  /** The form the picker is in. */
  get form(): HTMLFormElement | null { return this.#internals?.form ?? null; }
  /** Why the picker is not valid. */
  get validity(): ValidityState | undefined { return this.#internals?.validity; }
  /** The message the browser shows for it. */
  get validationMessage(): string { return this.#internals?.validationMessage ?? ""; }
  /** Whether the form checks this element. */
  get willValidate(): boolean { return this.#internals?.willValidate ?? false; }
  /** Check without showing a message.
   * @returns False when a required field is empty. */
  checkValidity(): boolean { return this.#internals?.checkValidity() ?? true; }
  /** Check and show the browser's message.
   * @returns False when a required field is empty. */
  reportValidity(): boolean { return this.#internals?.reportValidity() ?? true; }

  connectedCallback(): void {
    upgradeProperties(this, PROPERTIES);
    this.#build();
    this.#watcher ??= new MutationObserver(() => this.#render());
    this.#watcher.observe(this.ownerDocument.documentElement, { attributes: true, attributeFilter: ["lang"] });
    // A value given before the picker was on the page stands; otherwise the attributes fill it.
    if (this.#asking === 0) this.formResetCallback();
    else this.#render();
  }
  disconnectedCallback(): void { this.#watcher?.disconnect(); this.#watcher = null; }
  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (this.#asking === 0) return;
    // A framework that writes back what the picker just told it must not start the lists loading again.
    const shown = name === "country" || name === "state" || name === "city" ? this.#value[name] : null;
    if (!this.#failed.states && !this.#failed.cities && shown === (value ?? "")) return;
    if (name === "country") void this.#choose(value ?? "", this.getAttribute("state") ?? "", this.getAttribute("city") ?? "");
    else if (name === "state") void this.#choose(this.#value.country, value ?? "", this.#value.city);
    else if (name === "city") void this.#choose(this.#value.country, this.#value.state, value ?? "");
    else if (name === "countries") void this.#choose(this.#value.country, this.#value.state, this.#value.city);
    else { this.#render(); if (name === "fields" && this.#value.city !== "") void this.#needCities(); }
  }
  /** Back to the attributes' values, as a form's reset does. */
  formResetCallback(): void { void this.#choose(this.getAttribute("country") ?? "", this.getAttribute("state") ?? "", this.getAttribute("city") ?? ""); }
  /** A surrounding fieldset's disabled state. */
  formDisabledCallback(disabled: boolean): void { this.#formDisabled = disabled; this.#render(); }
  /** What the browser gives back after navigating back to the page. */
  formStateRestoreCallback(saved: string): void {
    const value = JSON.parse(saved) as Partial<KuniPickerValue>;
    this.value = value;
  }

  #shows(field: string): boolean { return this.fields.toLowerCase().split(/[\s,]+/).includes(field); }
  #offered(): readonly string[] {
    const allowed = codes(this.countries);
    const all = countries({ order: languageOf(this) }).map((one) => one.alpha2 as string);
    return allowed.length === 0 ? all : all.filter((code) => allowed.includes(code));
  }

  async #choose(wanted: string, state: string, city: string): Promise<void> {
    const found = countryOf(wanted)?.alpha2 ?? "";
    const code = found !== "" && this.#offered().includes(found) ? found : "";
    const ask = ++this.#asking;
    this.#failed = { states: false, cities: false };
    this.#cities = null; this.#loadingCities = null; this.#cityId = "";
    this.#value = { country: code, state: code === "" ? "" : state.trim(), city };
    this.#list = code === "" ? [] : null;
    this.removeAttribute("data-ready");
    this.#render();
    if (code !== "") {
      let list: readonly Subdivision[] = [];
      let lost = false;
      try { list = (await loadSubdivisions(code)) ?? []; }
      catch { lost = true; if (ask === this.#asking) this.#fail(code, "states"); }
      if (ask !== this.#asking) return;
      this.#list = list;
      this.#value.state = lost ? stateForm(code, this.#value.state) : stateCode(list, this.#value.state);
      // The cities may have arrived first, when no state could yet tell two of a name apart.
      this.#identify();
      this.#render();
      if (this.#value.city !== "" && this.#shows("city")) await this.#needCities();
      if (ask !== this.#asking) return;
    }
    this.setAttribute("data-ready", "true");
    this.#tell("kuni-load", { country: code });
  }
  #needCities(): Promise<void> {
    const code = this.#value.country;
    if (code === "" || this.#cities !== null) return Promise.resolve();
    const ask = this.#asking;
    this.#loadingCities ??= import("./cities.js").then(({ citiesOf }) => citiesOf(code)).then((cities) => {
      if (ask !== this.#asking) return;
      this.#cities = cities ?? [];
      this.#identify();
      if (this.#failed.cities) { this.#failed.cities = false; this.#render(); }
      else { this.#suggest(); this.#sync(); }
    }).catch(() => {
      if (ask !== this.#asking) return;
      this.#loadingCities = null; this.#fail(code, "cities");
    });
    return this.#loadingCities;
  }
  #fail(code: string, list: "states" | "cities"): void { this.#failed[list] = true; this.#render(); this.#tell("kuni-error", { country: code, message: WORDS.en.failed }); }
  #under(): string { return this.#list === null ? "" : cityState(this.#list, this.#value.state); }
  #identify(): void { this.#cityId = this.#cities === null ? "" : matchCity(this.#cities, this.#under(), this.#value.city)?.id ?? ""; }
  #detail(): KuniPickerDetail {
    const language = languageOf(this);
    const state = this.#list?.find((one) => one.code === this.#value.state);
    return { ...this.value, countryName: countryOf(this.#value.country)?.name[language] ?? "", stateName: state === undefined ? "" : state.name[language] ?? state.name.en };
  }
  #tell(type: string, detail: unknown): void { this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail })); }

  #build(): void {
    if (this.#parts !== null) return;
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}): HTMLElementTagNameMap[K] => {
      const element = this.ownerDocument.createElement(tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const boxes: Record<string, HTMLElement> = {};
    const labels: Record<string, HTMLElement> = {};
    const country = make("select", { id: "country", part: "select country", autocomplete: "country" });
    const state = make("select", { id: "state", part: "select state", autocomplete: "address-level1" });
    const city = make("input", { id: "city", part: "input city", type: "text", list: "cities", autocomplete: "off", "aria-describedby": "hint" });
    const options = make("datalist", { id: "cities" });
    const hint = make("small", { id: "hint", part: "hint" });
    const status = make("p", { role: "status", part: "status" });
    const grid = make("div", { part: "fields" });
    for (const [name, control] of [["country", country], ["state", state], ["city", city]] as const) {
      const box = make("div", { part: `field ${name}-field` });
      const label = make("label", { for: name, part: "label" });
      box.append(label, control);
      boxes[name] = box; labels[name] = label; grid.append(box);
    }
    boxes.city!.append(options, hint);
    const style = make("style"); style.textContent = STYLE;
    root.append(style, grid, status);
    this.#parts = { boxes, labels, country, state, city, options, hint, status };
    country.addEventListener("change", () => { void this.#choose(country.value, "", ""); this.#changed(); });
    state.addEventListener("change", () => {
      const listed = this.#cityId;
      this.#value.state = state.value;
      this.#identify();
      // A listed city of the state before is cleared; a town somebody typed is kept.
      if (listed !== "" && this.#cityId === "") this.#value.city = "";
      this.#render(); this.#changed();
    });
    city.addEventListener("focus", () => { void this.#needCities(); });
    city.addEventListener("input", () => { this.#value.city = city.value; this.#identify(); this.#suggest(); this.#sync(); void this.#needCities(); });
    // Told once the country's cities are in, so that a listed city's id is with it.
    city.addEventListener("change", () => { const ask = this.#asking; void this.#needCities().then(() => { if (ask === this.#asking) this.#changed(); }); });
    // A field in a shadow root does not submit the form around it on Enter.
    city.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.isComposing) this.form?.requestSubmit(); });
  }
  #changed(): void { this.#tell("change", this.#detail()); }
  #suggest(): void {
    if (this.#parts === null) return;
    const language = languageOf(this);
    const found = this.#cities === null ? [] : suggestCities(this.#cities, this.#under(), this.#value.city);
    this.#parts.options.replaceChildren(...found.map((city) => {
      const option = this.ownerDocument.createElement("option");
      option.value = language === "ja" ? city.name.ja ?? city.name.en : city.name.en;
      const state = this.#value.state === "" ? this.#list?.find((one) => one.code === city.subdivision) : undefined;
      if (state !== undefined) option.label = state.name[language] ?? state.name.en;
      return option;
    }));
  }
  #render(): void {
    const parts = this.#parts;
    if (parts === null) return;
    const language = languageOf(this);
    const words = WORDS[language];
    const disabled = this.disabled || this.#formDisabled;
    this.style.colorScheme = this.theme === "dark" || this.theme === "light" ? this.theme : "light dark";
    const option = (value: string, text: string): HTMLOptionElement => { const one = this.ownerDocument.createElement("option"); one.value = value; one.textContent = text; return one; };
    const offered = this.#offered();
    const first = [...new Set(codes(this.first))].filter((code) => offered.includes(code));
    const name = (code: string): HTMLOptionElement => option(code, countryOf(code)!.name[language]);
    parts.country.replaceChildren(option("", words.choose), ...first.map(name), ...(first.length === 0 ? [] : [this.ownerDocument.createElement("hr")]), ...offered.filter((code) => !first.includes(code)).map(name));
    parts.country.value = this.#value.country;
    const list = this.#list;
    const states = list === null ? [] : statesOf(list, this.#value.state, language);
    parts.state.replaceChildren(option("", list === null ? words.loading : words.choose), ...states.map((one) => option(one.code, one.name[language] ?? one.name.en)));
    parts.state.value = list === null ? "" : this.#value.state;
    parts.labels.country!.textContent = words.country;
    parts.labels.state!.textContent = stateWord(this.#value.country, list ?? [], language);
    parts.labels.city!.textContent = words.city;
    parts.boxes.country!.hidden = !this.#shows("country");
    // A country with no states has no field for one, rather than an empty list.
    parts.boxes.state!.hidden = !this.#shows("state") || (list !== null && list.length === 0 && this.#value.country !== "");
    parts.boxes.city!.hidden = !this.#shows("city");
    parts.country.disabled = disabled;
    parts.state.disabled = disabled || list === null || list.length === 0;
    parts.city.disabled = disabled;
    if (parts.city.value !== this.#value.city) parts.city.value = this.#value.city;
    for (const [field, control] of [["country", parts.country], ["state", parts.state], ["city", parts.city]] as const) control.setAttribute("aria-required", String(this.required && this.#shows(field)));
    parts.hint.textContent = words.hint;
    parts.status.textContent = this.#failed.states || this.#failed.cities ? words.failed : "";
    this.#suggest();
    this.#sync();
  }
  #sync(): void {
    const internals = this.#internals;
    const parts = this.#parts;
    if (internals === null || parts === null) return;
    const { country, state, city } = this.#value;
    const data = new FormData();
    data.append(this.countryField, country);
    if (this.#shows("state")) data.append(this.stateField, state);
    if (this.#shows("city")) {
      data.append(this.cityField, city);
      if (this.cityIdField !== null) data.append(this.cityIdField, this.#cityId);
    }
    internals.setFormValue(data, JSON.stringify({ country, state, city }));
    const words = WORDS[languageOf(this)];
    const missing: readonly [string, HTMLElement] | null = !this.required ? null
      : this.#shows("country") && country === "" ? [words.needCountry, parts.country]
      : this.#shows("state") && state === "" && !parts.boxes.state!.hidden ? [words.needState(parts.labels.state!.textContent ?? ""), parts.state]
      : this.#shows("city") && city.trim() === "" ? [words.needCity, parts.city]
      : null;
    if (missing === null) internals.setValidity({});
    else internals.setValidity({ valueMissing: true }, missing[0], missing[1]);
  }
}
const STYLE = `:host{display:block;max-width:100%;font-family:var(--kuni-picker-font,system-ui);color:var(--kuni-picker-color,CanvasText)}:host([hidden]),[hidden]{display:none!important}[part=fields]{display:grid;grid-template-columns:var(--kuni-picker-columns,repeat(auto-fit,minmax(min(100%,12rem),1fr)));gap:var(--kuni-picker-gap,12px);align-items:start}[part~=field]{display:grid;gap:4px;min-width:0}label{font-weight:600;line-height:1.4}select,input{box-sizing:border-box;width:100%;min-width:0;min-height:var(--kuni-picker-height,2.25rem);padding:0 8px;font:inherit;font-size:1rem;color:var(--kuni-picker-color,FieldText);background-color:var(--kuni-picker-background,Field);border:1px solid var(--kuni-picker-border,color-mix(in srgb,CanvasText 55%,transparent));border-radius:var(--kuni-picker-radius,6px)}select{-webkit-appearance:none;appearance:none;padding-inline-end:28px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:right 15px center,right 10px center;background-size:5px 5px;background-repeat:no-repeat}select:focus-visible,input:focus-visible{outline:3px solid var(--kuni-picker-accent,Highlight);outline-offset:1px}select:disabled,input:disabled{opacity:.6}small{font-size:.85rem;line-height:1.4}p{margin:0}p:not(:empty){margin-top:8px}@media (pointer:coarse){select,input{min-height:var(--kuni-picker-height,2.75rem)}}`;

/**
 * Register `<kuni-picker>` or a host's own tag, preserving an existing definition. Safe without a browser.
 * @param tag - The tag to register; kuni-picker by default.
 * @returns Nothing; the element is registered once when a browser is present.
 * @example
 * ```ts
 * import { definePicker } from "@johnmorrisdotca/kuni/picker";
 * console.log(definePicker());
 * ```
 */
export function definePicker(tag = "kuni-picker"): void {
  if (typeof customElements === "undefined" || customElements.get(tag) !== undefined) return;
  customElements.define(tag, tag === "kuni-picker" ? KuniPicker : class extends KuniPicker {});
}
