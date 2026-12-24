// The picker's behaviour against a small stand-in for the parts of a page it uses; e2e/picker.demo.ts holds it to real browsers.
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { KuniPicker } from "./picker";

const gate: { held: Promise<unknown> | null; fail: boolean; failCities: boolean } = { held: null, fail: false, failCities: false };
vi.mock("./load", async (actual) => {
  const real = await actual<typeof import("./load")>();
  return {
    loadSubdivisions: async (code: string) => {
      if (gate.fail) throw new Error("offline");
      if (code === "CA") await gate.held;
      return real.loadSubdivisions(code);
    },
  };
});

vi.mock("./cities", async (actual) => {
  const real = await actual<typeof import("./cities")>();
  return {
    ...real,
    citiesOf: async (code: string) => {
      if (gate.failCities) throw new Error("offline");
      return real.citiesOf(code);
    },
  };
});

class Fake extends EventTarget {
  children: Fake[] = [];
  attrs = new Map<string, string>();
  text = "";
  style: Record<string, string> = {};
  declare ownerDocument: unknown;
  constructor() {
    super();
    Object.defineProperty(this, "ownerDocument", { value: page });
  }
  getAttribute(name: string): string | null { return this.attrs.get(name) ?? null; }
  hasAttribute(name: string): boolean { return this.attrs.has(name); }
  setAttribute(name: string, value: string): void { this.#changed(name, value); }
  removeAttribute(name: string): void { if (this.attrs.has(name)) this.#changed(name, null); }
  #changed(name: string, value: string | null): void {
    const old = this.getAttribute(name);
    if (value === null) this.attrs.delete(name);
    else this.attrs.set(name, value);
    const own = this as unknown as { attributeChangedCallback?: (...all: unknown[]) => void; constructor: { observedAttributes?: readonly string[] } };
    if (own.constructor.observedAttributes?.includes(name)) own.attributeChangedCallback?.(name, old, value);
  }
  closest(): null { return null; }
  append(...nodes: Fake[]): void { this.children.push(...nodes); }
  replaceChildren(...nodes: Fake[]): void { this.children = nodes; }
  get textContent(): string { return this.text; }
  set textContent(value: string) { this.text = value; }
  attachShadow(): Fake { shadows.set(this, new Fake()); return shadows.get(this)!; }
  attachInternals(): unknown {
    const internals = {
      form: { requestSubmit: vi.fn() },
      willValidate: true,
      validity: {} as { valueMissing?: boolean },
      validationMessage: "",
      sent: {} as Record<string, string>,
      saved: "",
      setFormValue(data: FormData, saved: string) { this.sent = Object.fromEntries(data) as Record<string, string>; this.saved = saved; },
      setValidity(flags: { valueMissing?: boolean }, message = "") { this.validity = flags; this.validationMessage = message; },
      checkValidity() { return !this.validity.valueMissing; },
      reportValidity() { return !this.validity.valueMissing; },
    };
    inner.set(this, internals);
    return internals;
  }
}
const shadows = new Map<Fake, Fake>();
const inner = new Map<Fake, { sent: Record<string, string>; saved: string; validationMessage: string; form: { requestSubmit: ReturnType<typeof vi.fn> } }>();
const page = {
  documentElement: { lang: "en" },
  createElement: (tag: string) => Object.assign(new Fake(), { tag, value: "", hidden: false, disabled: false }),
};

interface Control extends Fake { value: string; hidden: boolean; disabled: boolean }
const find = (node: Fake, id: string): Control | undefined => (node.getAttribute("id") === id ? (node as Control) : node.children.map((child) => find(child, id)).find(Boolean));

let Picker: typeof KuniPicker;
beforeAll(async () => {
  vi.stubGlobal("HTMLElement", Fake);
  vi.stubGlobal("MutationObserver", class { observe = vi.fn(); disconnect = vi.fn(); });
  const registry = new Map<string, unknown>();
  vi.stubGlobal("customElements", { get: (tag: string) => registry.get(tag), define: (tag: string, one: unknown) => registry.set(tag, one) });
  const entry = await import("./picker");
  Picker = entry.KuniPicker;
  entry.definePicker();
  entry.definePicker("other-picker");
  await import("./picker-define");
});

async function mount(attributes: Record<string, string> = {}) {
  const host = new Picker();
  const fake = host as unknown as Fake;
  for (const [name, value] of Object.entries(attributes)) fake.setAttribute(name, value);
  const told: { type: string; detail: unknown }[] = [];
  for (const type of ["change", "kuni-load", "kuni-error"]) host.addEventListener(type, (event) => told.push({ type, detail: (event as CustomEvent).detail }));
  host.connectedCallback();
  const part = (id: string) => find(shadows.get(fake)!, id)!;
  const box = (id: string) => {
    const has = (node: Fake): Control | undefined => (node.children.some((child) => child.getAttribute("id") === id) ? (node as Control) : node.children.map(has).find(Boolean));
    return has(shadows.get(fake)!)!;
  };
  const ready = () => vi.waitFor(() => expect(host.getAttribute("data-ready")).toBe("true"));
  const choose = async (id: string, value: string, type = "change") => {
    part(id).value = value;
    part(id).dispatchEvent(new Event(type));
    if (id === "country") await ready();
  };
  await ready();
  return { host, part, box, choose, told, ready, internals: inner.get(fake)! };
}

describe("the picker element", () => {
  it("links country, state and city, and tells the change with codes and names", async () => {
    const { host, part, choose, told, internals } = await mount({ first: "CA US" });
    expect(part("country").children.slice(1, 3).map((option) => (option as Control).value)).toEqual(["CA", "US"]);
    expect(part("state").disabled).toBe(true);
    await choose("country", "CA");
    await choose("state", "CA-ON");
    await choose("city", "Toronto", "input");
    await choose("city", "Toronto");
    await vi.waitFor(() => expect(told.at(-1)?.detail).toEqual({ country: "CA", state: "CA-ON", city: "Toronto", cityId: "Q172", countryName: "Canada", stateName: "Ontario" }));
    expect(internals.sent).toEqual({ country: "CA", state: "CA-ON", city: "Toronto" });
    expect(host.value.cityId).toBe("Q172");
    expect((part("cities").children[0] as Control).value).toBe("Toronto");
    await choose("state", "CA-BC");
    expect(host.city).toBe("");
    await choose("country", "US");
    expect(host.value).toEqual({ country: "US", state: "", city: "", cityId: "" });
  });

  it("keeps a town that is not listed, under the names the page chose", async () => {
    const { part, choose, internals } = await mount({ country: "CA", state: "on", "country-field": "c", "state-field": "s", "city-field": "town", "city-id-field": "id" });
    await choose("city", "Tinytown", "input");
    expect(internals.sent).toEqual({ c: "CA", s: "CA-ON", town: "Tinytown", id: "" });
    await choose("state", "CA-BC");
    expect(part("city").value).toBe("Tinytown");
  });

  it("starts with stored values and goes back to them on reset", async () => {
    const { host, choose, ready, internals } = await mount({ country: "CA", state: "CA-ON", city: "Toronto" });
    await vi.waitFor(() => expect(host.cityId).toBe("Q172"));
    await choose("country", "JP");
    host.formResetCallback();
    await ready();
    expect(internals.sent).toEqual({ country: "CA", state: "CA-ON", city: "Toronto" });
    host.formStateRestoreCallback(JSON.stringify({ country: "US", state: "US-WA", city: "Seattle" }));
    await vi.waitFor(() => expect(host.cityId).not.toBe(""));
    expect([host.country, host.state, host.city]).toEqual(["US", "US-WA", "Seattle"]);
    host.state = "US-OR";
    await ready();
    host.city = "Portland";
    await ready();
    host.country = "JP";
    await ready();
    expect(host.country).toBe("JP");
    expect(host.form).not.toBeNull();
  });

  it("asks for each shown field when required, and for no state a country does not have", async () => {
    const { host, box, choose } = await mount({ required: "" });
    expect([host.checkValidity(), host.validationMessage]).toEqual([false, "Choose a country."]);
    await choose("country", "CA");
    expect(host.validationMessage).toBe("Choose the province.");
    await choose("state", "CA-ON");
    expect(host.validationMessage).toBe("Enter a city or town.");
    await choose("city", "Tinytown", "input");
    expect([host.reportValidity(), host.willValidate, host.validity]).toEqual([true, true, {}]);
    await choose("country", "AI");
    expect(box("state").hidden).toBe(true);
    await choose("city", "The Valley", "input");
    expect(host.checkValidity()).toBe(true);
    host.required = false;
    expect(host.required).toBe(false);
  });

  it("offers only the allowed countries, hides fields and speaks Japanese", async () => {
    const { host, part, box, internals } = await mount({ countries: "CA,JP", country: "US", fields: "country state", lang: "ja" });
    expect(part("country").children).toHaveLength(3);
    expect(host.country).toBe("");
    expect(box("city").hidden).toBe(true);
    expect(internals.sent).toEqual({ country: "", state: "" });
    host.countries = ["US"];
    host.first = "US";
    host.fields = "country state city";
    host.country = "US";
    host.disabled = true;
    host.theme = "dark";
    host.countryField = "c";
    host.stateField = "s";
    host.cityField = "t";
    host.cityIdField = "i";
    await vi.waitFor(() => expect(part("state").children.length).toBeGreaterThan(50));
    expect(part("country").disabled).toBe(true);
    expect([host.countries, host.first, host.fields, host.theme, host.disabled, host.countryField, host.stateField, host.cityField, host.cityIdField]).toEqual(["US", "US", "country state city", "dark", true, "c", "s", "t", "i"]);
    host.disabled = false;
    host.formDisabledCallback(true);
    expect(part("city").disabled).toBe(true);
  });

  it("drops a late answer for the country before", async () => {
    const { host, part, ready } = await mount();
    let release: (value?: unknown) => void = () => undefined;
    gate.held = new Promise((resolve) => { release = resolve; });
    host.value = { country: "CA" };
    host.value = { country: "JP" };
    await ready();
    release();
    await gate.held;
    gate.held = null;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(host.country).toBe("JP");
    expect(part("state").children).toHaveLength(48);
  });

  it("says when a list cannot be loaded, submits on Enter and upgrades properties set early", async () => {
    gate.fail = true;
    const { host, part, told, internals } = await mount({ country: "CA" });
    gate.fail = false;
    expect(told.some((one) => one.type === "kuni-error")).toBe(true);
    const enter = Object.assign(new Event("keydown"), { key: "Enter" });
    part("city").dispatchEvent(enter);
    expect(internals.form.requestSubmit).toHaveBeenCalled();
    host.disconnectedCallback();
    host.connectedCallback();
    const early = new Picker();
    Object.defineProperty(early, "country", { value: "JP", writable: true, configurable: true, enumerable: true });
    early.connectedCallback();
    await vi.waitFor(() => expect(early.country).toBe("JP"));
  });

  it("keeps a value given before it is on the page, early property or not", async () => {
    const value = { country: "CA", state: "CA-ON", city: "Toronto" };
    const made = new Picker();
    made.value = value;
    const early = new Picker();
    Object.defineProperty(early, "value", { value, writable: true, configurable: true, enumerable: true });
    for (const host of [made, early]) {
      host.connectedCallback();
      await vi.waitFor(() => expect(host.value).toEqual({ ...value, cityId: "Q172" }));
    }
  });

  it("keeps the stored state when the states cannot be loaded", async () => {
    gate.fail = true;
    const { internals } = await mount({ country: "CA", state: "CA-ON", city: "Toronto" });
    gate.fail = false;
    expect(internals.sent).toEqual({ country: "CA", state: "CA-ON", city: "Toronto" });
  });

  it("takes its message back when the cities arrive on a second try", async () => {
    const { part, told } = await mount({ country: "CA" });
    const status = () => shadows.get([...shadows.keys()].at(-1)!)!.children.at(-1)!.textContent;
    gate.failCities = true;
    part("city").dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(told.some((one) => one.type === "kuni-error")).toBe(true));
    expect(status()).not.toBe("");
    gate.failCities = false;
    part("city").dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(status()).toBe(""));
  });

  it("finds the city again when the states arrive after the cities", async () => {
    const { host, part, ready } = await mount();
    let release: (value?: unknown) => void = () => undefined;
    gate.held = new Promise((resolve) => { release = resolve; });
    // There are two Whitehorses, so only the stored state says which it is.
    host.value = { country: "CA", state: "yt", city: "Whitehorse" };
    part("city").dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(part("cities").children.length).toBeGreaterThan(0));
    release();
    await ready();
    gate.held = null;
    expect(host.value).toEqual({ country: "CA", state: "CA-YT", city: "Whitehorse", cityId: "Q2055" });
  });

  it("takes a value of the wrong type as text", async () => {
    const { host, ready } = await mount();
    host.value = { country: "CA", state: 5 as unknown as string, city: 7 as unknown as string };
    await ready();
    expect(host.value).toEqual({ country: "CA", state: "", city: "7", cityId: "" });
  });

  it("does not load again when an attribute is set to what it already shows", async () => {
    const { host, choose, told, ready } = await mount({ country: "CA", state: "CA-ON" });
    await choose("city", "Toronto", "input");
    await vi.waitFor(() => expect(host.cityId).toBe("Q172"));
    const loads = () => told.filter((one) => one.type === "kuni-load").length;
    const before = loads();
    host.city = "Toronto";
    host.state = "CA-ON";
    host.country = "CA";
    await ready();
    expect([host.getAttribute("data-ready"), loads(), host.cityId]).toEqual(["true", before, "Q172"]);
  });

  it("keeps saying the states are missing when the cities arrive on a second try", async () => {
    gate.fail = true; gate.failCities = true;
    const { part, told } = await mount({ country: "CA" });
    gate.fail = false;
    const status = () => shadows.get([...shadows.keys()].at(-1)!)!.children.at(-1)!.textContent;
    part("city").dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(told.filter((one) => one.type === "kuni-error")).toHaveLength(2));
    gate.failCities = false;
    part("city").dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(part("cities").children.length).toBeGreaterThan(0));
    expect(status()).not.toBe("");
  });

  it.each([["on", "CA-ON"], [" ca_on ", "CA-ON"], ["CA-ON", "CA-ON"], ["US-banana", ""], ["US-WA", ""], ["Ontario", ""], ["", ""]])("holds the state %j, unchecked, only in the form of a code", async (state, kept) => {
    gate.fail = true;
    const { internals } = await mount({ country: "CA", state });
    gate.fail = false;
    expect(internals.sent.state).toBe(kept);
  });

  it.each([null, undefined])("shows the attributes when value is %s before it is on the page", async (nothing) => {
    const made = new Picker();
    (made as unknown as Fake).setAttribute("country", "CA");
    made.value = nothing;
    made.connectedCallback();
    await vi.waitFor(() => expect(made.getAttribute("data-ready")).toBe("true"));
    expect(made.country).toBe("CA");
  });
});
