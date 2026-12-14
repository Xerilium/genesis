import { describe, expect, it } from "vitest";
import { ContextBuilder } from "./context-builder.js";
import { ContextError } from "./context-error.js";
import { Slot } from "./slot.js";

const count = new Slot<number>("count");

describe("ContextBuilder", () => {
  // @req FR:runtime-conventions/context.provide
  // @req FR:runtime-conventions/$context-builder
  it("accepts one value for a slot", () => {
    const context = new ContextBuilder().provide(count, 1).build();
    expect(context.get(count)).toBe(1);
  });

  // @req FR:runtime-conventions/context.provide.duplicate
  it("throws when a slot already has a value", () => {
    const builder = new ContextBuilder().provide(count, 1);
    expect(() => builder.provide(count, 2)).toThrow(ContextError);
    expect(() => builder.provideFactory(count, () => 2)).toThrow(
      "'count' already has a value",
    );
    expect(builder.build().get(count)).toBe(1);
  });

  // @req FR:runtime-conventions/context.provide.factory
  it("accepts a factory for a slot", () => {
    const context = new ContextBuilder().provideFactory(count, () => 7).build();
    expect(context.get(count)).toBe(7);
  });

  // @req FR:runtime-conventions/context.read.has
  it("reports whether a slot has a value", () => {
    const builder = new ContextBuilder();
    expect(builder.has(count)).toBe(false);
    builder.provide(count, 1);
    expect(builder.has(count)).toBe(true);
  });
});
