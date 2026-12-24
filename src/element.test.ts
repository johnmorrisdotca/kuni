// What <kuni-card> does before it has drawn anything; the e2e tests hold the drawn card to real browsers.
import { describe, expect, it, vi } from "vitest";

import type { KuniCardOptions } from "./element";

describe("the card element", () => {
  it("takes the properties a framework set before it was registered", async () => {
    vi.stubGlobal("HTMLElement", class extends EventTarget {
      isConnected = false;
      ownerDocument = { documentElement: {} };
      attrs = new Map<string, string>();
      attachShadow() { return {}; }
      setAttribute(name: string, value: string) { this.attrs.set(name, value); }
      getAttribute(name: string) { return this.attrs.get(name) ?? null; }
      hasAttribute(name: string) { return this.attrs.has(name); }
    });
    vi.stubGlobal("MutationObserver", class { observe = vi.fn(); disconnect = vi.fn(); });
    const { KuniCard } = await import("./element");
    const options: KuniCardOptions = { capital: false };
    const card = new KuniCard();
    for (const [name, value] of [["options", options], ["code", "CA"]] as const) Object.defineProperty(card, name, { value, writable: true, configurable: true, enumerable: true });
    card.connectedCallback();
    expect([card.options, card.capital, card.getAttribute("code")]).toEqual([options, false, "CA"]);
    vi.unstubAllGlobals();
  });
});
