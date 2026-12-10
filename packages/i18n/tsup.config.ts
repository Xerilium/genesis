import { defineConfig } from "tsup";

// Entries mirror `exports` in package.json. `i18next` stays external.
export default defineConfig({
  entry: { index: "src/index.ts", guard: "src/guard.ts" },
  format: ["esm"],
  dts: true,
  target: "es2022",
  splitting: false,
  clean: false,
  tsconfig: "tsconfig.json",
});
