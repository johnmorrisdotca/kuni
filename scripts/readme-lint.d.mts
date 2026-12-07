// Types for the shared README check used by Kuni's tests.
import type { PackageJson } from "./family-thumbnail.mjs";

interface ReadmeInputs {
  readme: string;
  pkg: PackageJson & {
    homepage?: string;
    version: string;
    files?: string[];
    exports?: Record<string, unknown>;
    bin?: string | Record<string, string>;
  };
  pictures: { file: string; bytes: number }[];
  job?: string | null;
}

export const REQUIRED_SECTIONS: [name: string, ...checks: unknown[]][];
export function readInputs(root: string): ReadmeInputs;
export function lintReadme(inputs: ReadmeInputs & { minSubjects?: number; apiUrl?: string }): string[];
