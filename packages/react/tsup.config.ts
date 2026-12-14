import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const { name, version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { name: string; version: string };

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true,
  // @req FR:devops-build/version.stamp
  banner: { js: `/*! ${name} v${version} */` },
  external: ["react", "react-dom", "react/jsx-runtime"],
});
