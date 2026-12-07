// The shared documentation-site tests build every entry point to measure its size; with the country data that takes longer than vitest's five seconds on a slow runner.
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { testTimeout: 30000 } });
