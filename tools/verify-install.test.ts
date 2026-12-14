/**
 * Regression guard for the stale-install check itself: a CRLF-only diff (old
 * Windows checkout, `pnpm-lock.yaml` normalized to LF by the `eol=lf` rule but
 * pnpm always writes `node_modules/.pnpm/lock.yaml` with LF regardless) must
 * not trip the guard, and a missing `node_modules/.pnpm/lock.yaml` (no install
 * yet, or one interrupted mid-write) must fail with the same remediation
 * message instead of a raw ENOENT.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import setup from "./verify-install.ts";

vi.mock("node:fs", () => ({ readFileSync: vi.fn() }));

const STALE_MESSAGE =
  "Installed dependencies do not match pnpm-lock.yaml. Run `pnpm install`.";

function mockLockfiles(installed: string | Error, expected: string): void {
  vi.mocked(readFileSync).mockImplementation((path) => {
    if (String(path).includes("node_modules")) {
      if (installed instanceof Error) throw installed;
      return installed;
    }
    return expected;
  });
}

describe("verify-install", () => {
  it("passes when the installed and expected lockfiles match", () => {
    mockLockfiles("lock: content\n", "lock: content\n");
    expect(setup).not.toThrow();
  });

  // @req FR:runtime-conventions/tooling.install.crlf
  it("ignores a CRLF-only difference from the installed lockfile", () => {
    mockLockfiles("lock:\r\ncontent\r\n", "lock:\ncontent\n");
    expect(setup).not.toThrow();
  });

  // @req FR:runtime-conventions/tooling.install
  it("throws remediation when lockfile content actually differs", () => {
    mockLockfiles("lock: old\n", "lock: new\n");
    expect(setup).toThrow(STALE_MESSAGE);
  });

  it("throws remediation, not a raw ENOENT, when the install lockfile is missing", () => {
    const enoent = Object.assign(new Error("ENOENT"), { code: "ENOENT" });
    mockLockfiles(enoent, "lock: content\n");
    expect(setup).toThrow(STALE_MESSAGE);
  });
});
