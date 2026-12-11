// The demo's own tests: a real browser, real taps. `pnpm test:demo` builds the demo and runs them.
import { defineConfig, devices } from "@playwright/test";

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

export default defineConfig({
  // One browser at a time on a machine: kazoku-ui's lock and queue, taken before the first test (nothing in CI).
  globalSetup: "@johnmorrisdotca/kazoku-ui/testing/global-setup",
  testDir: "e2e",
  testMatch: ["*.demo.ts", "docs-site.demo.mjs"],
  fullyParallel: true,
  forbidOnly: true,
  reporter: "list",
  // Routes serve the built pages at this test origin without opening a listener.
  use: { baseURL: "http://kuni.test:8121", reducedMotion: "reduce", locale: "en-US" },
  projects: [
    { name: "chromium-phone", use: { ...devices["Desktop Chrome"], ...phone } },
    { name: "chromium-desk", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    // WebKit on a desktop viewport with touch: `isMobile` is Chromium's to honour.
    { name: "webkit-phone", use: { ...devices["Desktop Safari"], viewport: phone.viewport, hasTouch: true } },
  ],
});
