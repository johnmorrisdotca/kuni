// What the two elements, <kuni-card> and <kuni-picker>, both need of a page.

// A stand-in where there is no DOM, so that the entries are safe to import on a server.
export const ElementBase: typeof HTMLElement = typeof HTMLElement === "undefined" ? class {} as unknown as typeof HTMLElement : HTMLElement;

/** A property set before the element was registered sits on the instance and hides the class's own: set it again. */
export function upgradeProperties(element: HTMLElement, names: readonly string[]): void {
  const host = element as unknown as Record<string, unknown>;
  for (const name of names) if (Object.hasOwn(host, name)) {
    const value = host[name]; delete host[name]; host[name] = value;
  }
}

/** Japanese where the element, something around it or the page says so; English otherwise. */
export const languageOf = (element: Element): "en" | "ja" => (element.getAttribute("lang") ?? element.closest("[lang]")?.getAttribute("lang") ?? element.ownerDocument.documentElement.lang).toLowerCase().startsWith("ja") ? "ja" : "en";
