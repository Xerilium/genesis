import { describe, expect, it } from "vitest";
import { Slots } from "../context/slots.js";
import { FrozenClock } from "./frozen-clock.js";
import { TestContext } from "./test-context.js";

describe("TestContext.create", () => {
  // @req FR:runtime-conventions/testing.context
  it("returns a new Context with a frozen clock for the given year", () => {
    const context = TestContext.create({ year: 2031 });
    const clock = context.get(Slots.clock);
    expect(clock).toBeInstanceOf(FrozenClock);
    expect(clock.now().getUTCFullYear()).toBe(2031);
  });

  // @req FR:runtime-conventions/testing.context
  it("returns a different Context on every call", () => {
    expect(TestContext.create({ year: 2031 })).not.toBe(
      TestContext.create({ year: 2031 }),
    );
  });

  // @req FR:runtime-conventions/testing.input
  it("uses the clock that options give", () => {
    const clock = { now: () => new Date(0) };
    expect(TestContext.create({ clock }).get(Slots.clock)).toBe(clock);
  });

  // @req FR:runtime-conventions/testing.input
  it("passes extensions and storage on to Genesis", () => {
    const storage = {
      getItem: () => "x",
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(TestContext.create({ year: 2031, storage }).get(Slots.storage)).toBe(
      storage,
    );
  });
});
