/**
 * Coverage and orphan rules run as part of `pnpm test`, not here, so the build
 * stays fast and so test failures surface in the standard test report rather
 * than as install-time errors.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RegistryBuilder } from "../src/error-registry/build.js";

const __filename = fileURLToPath(import.meta.url);
const PACKAGE_ROOT = path.resolve(path.dirname(__filename), "..");

// @req FR:error-registry/build.@script
// @req FR:error-registry/build.invocation
const result = RegistryBuilder.build({
  packageName: "Core",
  // The generated file sits in `src/error-registry/generated`, so it reaches the
  // module that declares `RegisteredErrorCodes` by a relative path.
  augmentModule: "../registered-error-codes.js",
  codesDir: path.join(PACKAGE_ROOT, "codes"),
  distDir: path.join(PACKAGE_ROOT, "src", "error-registry", "generated"),
  localesDir: path.join(PACKAGE_ROOT, "locales", "en"),
});

console.log(
  `@xerilium/genesis-core: built ${result.count} error registry entr${result.count === 1 ? "y" : "ies"}.`,
);
