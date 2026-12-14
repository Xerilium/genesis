import { describe, expect, it, vi } from "vitest";
import { FrozenClock } from "./frozen-clock.js";

describe("FrozenClock", () => {
  // @req FR:runtime-conventions/testing.clock
  // @req FR:runtime-conventions/testing.@api
  it("reports 15 June of the given year", () => {
    expect(new FrozenClock(1999).now().toISOString()).toBe(
      "1999-06-15T00:00:00.000Z",
    );
  });

  // @req FR:runtime-conventions/testing.clock.year
  it("keeps the year it was given", () => {
    expect(new FrozenClock(1999).year).toBe(1999);
  });

  // @req FR:runtime-conventions/testing.clock.zone
  it("stays inside the year in every time zone", () => {
    const date = new FrozenClock(1999).now();
    for (const offsetHours of [-12, 0, 14]) {
      const shifted = new Date(date.getTime() + offsetHours * 3_600_000);
      expect(shifted.getUTCFullYear()).toBe(1999);
    }
  });

  // @req FR:runtime-conventions/testing.clock
  it("returns a copy, so a caller cannot move the clock", () => {
    const clock = new FrozenClock(1999);
    clock.now().setUTCFullYear(1970);
    expect(clock.now().getUTCFullYear()).toBe(1999);
  });
});

describe("FrozenClock.freeze", () => {
  const clock = FrozenClock.freeze(1999);

  // @req FR:runtime-conventions/testing.freeze
  it("pins Date for the tests of the file", () => {
    expect(new Date().getUTCFullYear()).toBe(1999);
    expect(clock.year).toBe(1999);
  });

  // @req FR:runtime-conventions/testing.freeze.scope
  it("fakes Date only", async () => {
    expect(vi.getMockedSystemTime()).not.toBeNull();
    await expect(
      new Promise((resolve) => setTimeout(() => resolve("done"), 1)),
    ).resolves.toBe("done");
  });
});

describe("after FrozenClock.freeze", () => {
  // @req FR:runtime-conventions/testing.freeze.restore
  it("restores real timers", () => {
    expect(vi.isFakeTimers()).toBe(false);
    expect(new Date().getUTCFullYear()).not.toBe(1999);
  });
});
