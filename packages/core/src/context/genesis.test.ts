import { describe, expect, it } from "vitest";
import { SystemClock } from "./clock.js";
import { ContextError } from "./context-error.js";
import type { ContextExtension } from "./context-extension.js";
import { Genesis } from "./genesis.js";
import { MemoryStore } from "./memory-store.js";
import { Slot } from "./slot.js";
import { Slots } from "./slots.js";

const log = new Slot<string[]>("log");

function recorder(name: string, calls: string[]): ContextExtension {
  return { name, install: () => void calls.push(name) };
}

describe("Genesis.create", () => {
  // @req FR:runtime-conventions/context.create
  it("returns a new Context on every call", () => {
    expect(Genesis.create()).not.toBe(Genesis.create());
  });

  // @req FR:runtime-conventions/context.create.isolated
  it("shares no state between two Contexts", () => {
    const first = Genesis.create();
    const second = Genesis.create();
    first.get(Slots.storage).setItem("key", "value");
    expect(second.get(Slots.storage).getItem("key")).toBeNull();
  });

  // @req FR:runtime-conventions/context.builtin
  it("registers the clock and storage before it installs an extension", () => {
    let seen: unknown[] = [];
    const extension: ContextExtension = {
      name: "probe",
      install: (builder) => {
        seen = [builder.has(Slots.clock), builder.has(Slots.storage)];
      },
    };
    Genesis.create({ extensions: [extension] });
    expect(seen).toEqual([true, true]);
  });

  // @req FR:runtime-conventions/builtin.clock.default
  it("uses the system time when options give no clock", () => {
    expect(Genesis.create().get(Slots.clock)).toBeInstanceOf(SystemClock);
  });

  // @req FR:runtime-conventions/builtin.storage.default
  it("uses an in-memory store when options give no storage", () => {
    expect(Genesis.create().get(Slots.storage)).toBeInstanceOf(MemoryStore);
  });

  // @req FR:runtime-conventions/context.input
  it("uses the clock and storage that options give", () => {
    const clock = { now: () => new Date(0) };
    const storage = new MemoryStore();
    const context = Genesis.create({ clock, storage });
    expect(context.get(Slots.clock)).toBe(clock);
    expect(context.get(Slots.storage)).toBe(storage);
  });

  // @req FR:runtime-conventions/context.install
  it("installs each extension in the order given", () => {
    const calls: string[] = [];
    Genesis.create({
      extensions: [recorder("a", calls), recorder("b", calls)],
    });
    expect(calls).toEqual(["a", "b"]);
  });

  // @req FR:runtime-conventions/context.install.extension
  // @req FR:runtime-conventions/$context-extension
  it("lets an extension register its values through the builder", () => {
    const extension: ContextExtension = {
      name: "logging",
      install: (builder) => void builder.provide(log, ["ready"]),
    };
    expect(Genesis.create({ extensions: [extension] }).get(log)).toEqual([
      "ready",
    ]);
  });

  // @req FR:runtime-conventions/context.provide.factory
  it("lets an extension register a factory that reads another slot", () => {
    const extension: ContextExtension = {
      name: "logging",
      install: (builder) =>
        void builder.provideFactory(log, (context) => [
          context.get(Slots.clock).now().toISOString(),
        ]),
    };
    const clock = { now: () => new Date(0) };
    expect(Genesis.create({ clock, extensions: [extension] }).get(log)).toEqual(
      ["1970-01-01T00:00:00.000Z"],
    );
  });

  // @req FR:runtime-conventions/context.install.failure
  it("names the extension when its install fails", () => {
    const extension: ContextExtension = {
      name: "bad",
      install: (builder) =>
        void builder.provide(Slots.clock, { now: () => new Date(0) }),
    };
    expect(() => Genesis.create({ extensions: [extension] })).toThrow(
      /Extension 'bad'/,
    );
  });

  // @req FR:runtime-conventions/context.install.failure.cause
  it("keeps the original failure as the cause", () => {
    const cause = new Error("boom");
    const extension: ContextExtension = {
      name: "bad",
      install: () => {
        throw cause;
      },
    };
    try {
      Genesis.create({ extensions: [extension] });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ContextError);
      expect((error as ContextError).cause).toBe(cause);
    }
  });

  // @req FR:runtime-conventions/context.install.failure
  it("reports a thrown value that is not an Error", () => {
    const extension: ContextExtension = {
      name: "odd",
      install: () => {
        throw "text";
      },
    };
    expect(() => Genesis.create({ extensions: [extension] })).toThrow(
      "Extension 'odd'",
    );
  });
});
