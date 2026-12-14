import { describe, expect, it } from "vitest";
import { Context } from "./context.js";
import { ContextBuilder } from "./context-builder.js";
import { ContextError } from "./context-error.js";
import { Slot } from "./slot.js";

const greeting = new Slot<string>("greeting");
const other = new Slot<string>("greeting");
const left = new Slot<string>("left");
const right = new Slot<string>("right");

function build(): Context {
  return new ContextBuilder().provide(greeting, "hello").build();
}

describe("Context", () => {
  // @req FR:runtime-conventions/context.read
  // @req FR:runtime-conventions/context.output
  it("returns the value registered for a slot", () => {
    expect(build().get(greeting)).toBe("hello");
  });

  // @req FR:runtime-conventions/context.read.has
  it("reports whether a slot has a value", () => {
    const context = build();
    expect(context.has(greeting)).toBe(true);
    expect(context.has(other)).toBe(false);
  });

  // @req FR:runtime-conventions/context.read.missing
  it("throws an error that names the slot when it has no value", () => {
    const error = (() => {
      try {
        build().get(other);
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(ContextError);
    expect((error as ContextError).slot).toBe("greeting");
    expect((error as ContextError).message).toContain("'greeting'");
  });

  // @req FR:runtime-conventions/context.slot.identity
  // @req FR:runtime-conventions/$slot
  it("treats two slots with the same name as different slots", () => {
    expect(() => build().get(other)).toThrow(ContextError);
  });

  // @req FR:runtime-conventions/context.sealed
  it("ignores a builder registration made after build", () => {
    const builder = new ContextBuilder().provide(greeting, "hello");
    const context = builder.build();
    builder.provide(other, "late");
    expect(context.has(other)).toBe(false);
  });

  // @req FR:runtime-conventions/context.create.isolated
  it("keeps a factory value private to the Context that built it", () => {
    const builder = new ContextBuilder().provideFactory(
      greeting,
      () => `${Math.random()}`,
    );
    const first = builder.build();
    const second = builder.build();
    expect(first.get(greeting)).not.toBe(second.get(greeting));
  });
});

describe("Context factories", () => {
  // @req FR:runtime-conventions/context.provide.factory.lazy
  it("runs the factory on the first read, and passes the Context in", () => {
    const calls: Context[] = [];
    const context = new ContextBuilder()
      .provideFactory(greeting, (ctx) => {
        calls.push(ctx);
        return "made";
      })
      .build();
    expect(calls).toEqual([]);
    expect(context.get(greeting)).toBe("made");
    expect(calls).toEqual([context]);
  });

  // @req FR:runtime-conventions/context.provide.factory.once
  it("returns the same value on every later read", () => {
    let runs = 0;
    const context = new ContextBuilder()
      .provideFactory(greeting, () => {
        runs += 1;
        return { runs } as unknown as string;
      })
      .build();
    expect(context.get(greeting)).toBe(context.get(greeting));
    expect(runs).toBe(1);
  });

  // @req FR:runtime-conventions/context.provide.factory.circular
  it("throws an error that names the slot when a factory reads its own slot", () => {
    const context = new ContextBuilder()
      .provideFactory(left, (ctx) => ctx.get(right))
      .provideFactory(right, (ctx) => ctx.get(left))
      .build();
    expect(() => context.get(left)).toThrow(/Slot 'left' reads itself/);
  });

  // @req FR:runtime-conventions/context.provide.factory.retry
  it("lets a factory that failed run again on the next read", () => {
    let fail = true;
    const context = new ContextBuilder()
      .provideFactory(greeting, () => {
        if (fail) throw new Error("not yet");
        return "ready";
      })
      .build();
    expect(() => context.get(greeting)).toThrow("not yet");
    fail = false;
    expect(context.get(greeting)).toBe("ready");
  });
});
