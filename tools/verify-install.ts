/**
 * Vitest globalSetup: refuse to run on an out-of-date install.
 *
 * A checkout pulled forward without `pnpm install` keeps the old packages, so
 * tests fail in ways that look like code regressions.
 * pnpm writes the lockfile it actually installed to `node_modules/.pnpm/lock.yaml`;
 * any difference from `pnpm-lock.yaml` means the install is stale.
 */
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const STALE_INSTALL_MESSAGE =
  "Installed dependencies do not match pnpm-lock.yaml. Run `pnpm install`.";

export class InstallVerifier {
  /**
   * Line endings don't signal a stale install; only content does.
   *
   * @req FR:runtime-conventions/tooling.install.crlf
   */
  private static normalize(contents: string): string {
    return contents.replace(/\r\n/g, "\n");
  }

  /**
   * Throw when the installed lockfile differs from the committed one.
   *
   * @req FR:runtime-conventions/tooling.install
   */
  static verify(): void {
    let installed: string;
    try {
      installed = readFileSync(
        new URL("node_modules/.pnpm/lock.yaml", root),
        "utf8",
      );
    } catch {
      /**
       * Source: missing node_modules/.pnpm/lock.yaml — no install ever ran, or one was interrupted.
       * Reason: a raw ENOENT stack gives no remediation.
       * Action: report it as the same stale-install case.
       */
      throw new Error(STALE_INSTALL_MESSAGE);
    }
    const expected = readFileSync(new URL("pnpm-lock.yaml", root), "utf8");
    if (
      InstallVerifier.normalize(installed) !==
      InstallVerifier.normalize(expected)
    ) {
      throw new Error(STALE_INSTALL_MESSAGE);
    }
  }
}

/** Vitest calls the default export as the global setup. */
export default InstallVerifier.verify;
