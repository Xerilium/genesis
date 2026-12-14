import { describe, expect, it } from "vitest";
import { Genesis } from "../context/genesis.js";
import { TestContext } from "../test/test-context.js";
import { Logger } from "./logger.js";
import { LoggingExtension } from "./logging-extension.js";
import { LoggingSlots } from "./slots.js";
import type { LogRecord } from "./types.js";

describe("LoggingExtension", () => {
  /** @req FR:logging/context.extension */
  it("registers the registry, session, and dangerously slots", () => {
    const context = Genesis.create({ extensions: [new LoggingExtension()] });
    expect(context.has(LoggingSlots.registry)).toBe(true);
    expect(context.has(LoggingSlots.session)).toBe(true);
    expect(context.has(LoggingSlots.dangerously)).toBe(true);
    expect(new LoggingExtension().name).toBe("logging");
  });

  /** @req FR:logging/context.slots */
  it("gives each slot its own name", () => {
    const names = [
      LoggingSlots.registry,
      LoggingSlots.session,
      LoggingSlots.dangerously,
    ].map((slot) => slot.name);
    expect(new Set(names).size).toBe(3);
  });

  /** @req FR:logging/context.isolated */
  it("shares no providers or session between two Contexts", () => {
    const records: LogRecord[] = [];
    const a = TestContext.create({
      year: 2000,
      extensions: [new LoggingExtension()],
    });
    const b = TestContext.create({
      year: 2000,
      extensions: [new LoggingExtension()],
    });
    Logger.init(a, { providers: [{ emit: (r) => records.push(r) }] });

    Logger.create(a, "A").debug("One");
    Logger.create(b, "B").debug("Two");

    expect(records.map((r) => r.action)).toEqual(["One"]);
    expect(a.get(LoggingSlots.session).get().userId).not.toBe(
      b.get(LoggingSlots.session).get().userId,
    );
  });

  /** @req FR:logging/dangerously.no-transport */
  it("builds a Dangerously that sends nothing until the application gives it a transport", () => {
    const context = Genesis.create({ extensions: [new LoggingExtension()] });
    expect(() =>
      context.get(LoggingSlots.dangerously).log("S", "A", {}),
    ).not.toThrow();
  });

  /** @req FR:logging/context.extension */
  it("throws the missing-slot error when a Context has no logging extension", () => {
    const context = Genesis.create();
    expect(() => Logger.create(context, "S")).toThrow(/logging\.registry/);
    expect(() => Logger.init(context, { providers: [] })).toThrow(
      /logging\.registry/,
    );
    expect(() =>
      Logger.wasLogged(context, { code: "X", message: "x" }),
    ).toThrow(/logging\.registry/);
  });
});
