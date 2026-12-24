// The card's pictures: where a flag and a map come from, and what is taken out of an SVG before it is shown.
import type { MapBox } from "@johnmorrisdotca/chizu";

import type { KuniCardOptions } from "./element";

export const flagSvg = async (code: string): Promise<string | null> => {
  const address = `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/hata@1/dist/flags/${code.toLowerCase()}.js`;
  return (await import(/* @vite-ignore */ address)).default ?? null;
};
export const mapSvg = async (code: string, language: "en" | "ja", drawing: Pick<KuniCardOptions, "colors" | "capital"> = {}): Promise<string | null> => {
  const base = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/chizu@1/dist/";
  const { loadCountry, loadDivisions, loadFeatures } = await import(/* @vite-ignore */ `${base}load-entry.js`);
  const { drawChizu } = await import(/* @vite-ignore */ `${base}draw-entry.js`);
  const map = code.includes("-") ? await loadDivisions(code.split("-")[0]) : await loadCountry(code);
  if (!map) return null;
  let tones = {};
  let box: MapBox | undefined;
  if (code.includes("-")) {
    const region = map.regions.find((region: { iso?: string }) => region.iso === code);
    if (!region) return null;
    const { focusBox } = await import(/* @vite-ignore */ `${base}index.js`);
    box = focusBox(map, [region.code]); tones = { [region.code]: "selected" };
  }
  const colors = Object.fromEntries(Object.entries(drawing.colors ?? {}).map(([key, colour]) => [map.regions.find((region: { code: string; iso?: string }) => region.code === key || region.iso === key)?.code ?? key, colour]));
  const featureLayer = drawing.capital === false ? null : await loadFeatures(map.id);
  return drawChizu(map, { language, tones, colors, box, style: true, featureLayer, features: drawing.capital === false ? [] : ["capitals"] });
};

// What in CSS can load from outside the drawing: an import, a url() that is not a part of it, image-set, or an escape that hides any of these.
const loads = (css: string): boolean => /@import|image-set\(|url\((?!\s*["']?#)|\\/i.test(css);

/** The SVG in the text as an element of this page, without scripts, event handlers, or anything that leads out of it; null where the text is not one SVG. */
export function safeSvg(page: Document, value: string, label: string): SVGElement | null {
  const parsed = new DOMParser().parseFromString(value, "image/svg+xml");
  if (parsed.querySelector("parsererror") || parsed.documentElement.localName !== "svg") return null;
  // Cleaned where it was parsed, which loads nothing: an element brought into the page first may ask for its address at once.
  const svg = parsed.documentElement as unknown as SVGElement;
  for (const node of svg.querySelectorAll("script,foreignObject,iframe,object,embed,image")) node.remove();
  // An HTML element inside a drawing loads and styles as it would in the page.
  for (const node of svg.querySelectorAll("*")) if (node.namespaceURI !== svg.namespaceURI) node.remove();
  // An animation can give a link back its address after it was taken out.
  for (const node of svg.querySelectorAll("[attributeName]")) if (/(^|:)href$/i.test(node.getAttribute("attributeName")!.trim())) node.remove();
  for (const node of [svg, ...svg.querySelectorAll("*")]) for (const attr of [...node.attributes]) {
    const name = attr.localName.toLowerCase();
    if (name.startsWith("on") || name === "base" || (name === "href" && !attr.value.startsWith("#")) || loads(attr.value)) node.removeAttributeNode(attr);
  }
  for (const style of svg.querySelectorAll("style")) {
    if (loads(style.textContent ?? "")) style.remove();
    else style.textContent = (style.textContent ?? "").replaceAll(':root:not([data-theme="light"])', ':host(:not([theme="light"]))').replaceAll(':root[data-theme="dark"]', ':host([theme="dark"])');
  }
  svg.setAttribute("role", "img"); svg.setAttribute("aria-label", label); return page.importNode(svg, true);
}
