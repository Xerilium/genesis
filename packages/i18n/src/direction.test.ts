import { describe, it, expect } from "vitest";
import { getTextDirection } from "./direction";

describe("getTextDirection", () => {
  // @req FR:i18n/lang.dir
  // @req FR:i18n/lang.dir.@function
  it("returns rtl for right-to-left languages", () => {
    expect(getTextDirection("ar")).toBe("rtl");
    expect(getTextDirection("he")).toBe("rtl");
    expect(getTextDirection("fa")).toBe("rtl");
  });

  // @req FR:i18n/lang.dir
  it("returns ltr for left-to-right languages", () => {
    expect(getTextDirection("en")).toBe("ltr");
    expect(getTextDirection("fr")).toBe("ltr");
    expect(getTextDirection("ja")).toBe("ltr");
  });

  // @req FR:i18n/lang.dir
  // @req FR:i18n/lang.dir.case
  it("ignores the region subtag and is case-insensitive", () => {
    expect(getTextDirection("ar-EG")).toBe("rtl");
    expect(getTextDirection("AR")).toBe("rtl");
    expect(getTextDirection("en-US")).toBe("ltr");
  });

  // @req FR:i18n/lang.dir
  it("treats an unknown or empty tag as ltr", () => {
    expect(getTextDirection("")).toBe("ltr");
    expect(getTextDirection("qps-ploc")).toBe("ltr");
  });
});
