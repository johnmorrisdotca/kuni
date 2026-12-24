// The shared documentation-site tests build every entry point to measure its size; with the country data that takes longer than vitest's five seconds on a slow runner.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      // Measure the package implementation and offline data transformations. Generated tables and entries are covered by the data check.
      include: [
        "src/*.ts",
        "demo/downloads.js",
        "scripts/{cities,cities-config,cities-write,city-facts,city-populations,en-names,facts,groupings,largest-city,metro-links,reserved,status,subdivision-facts,trivia,urban-facts,withdrawn,world-bank}.ts",
      ],
      exclude: ["**/*.test.*", "**/*.d.ts"],
      thresholds: { lines: 88, branches: 76, functions: 84, statements: 84 },
    },
  },
});
