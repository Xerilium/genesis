import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("busy button", () => {
  it("keeps its label in the accessibility tree", () => {
    const css = readFileSync(
      resolve(process.cwd(), "src/css/button.css"),
      "utf8",
    );
    const rule = css.match(
      /\.gen-btn\[aria-busy="true"\] > \.gen-btn__label \{([^}]*)\}/,
    );
    expect(rule, "busy label rule").not.toBeNull();
    expect(rule![1]).not.toMatch(/visibility:\s*hidden|display:\s*none/);
  });
});
