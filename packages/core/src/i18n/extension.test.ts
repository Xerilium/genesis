import { describe, expect, it } from "vitest";
import { Genesis } from "../context/genesis.js";
import { I18nExtension } from "./extension.js";
import type { I18nLogger } from "./ports.js";
import { I18nSlots } from "./slots.js";
import { TestI18n } from "./test/test-i18n.js";

describe("I18nExtension", () => {
  // @req FR:i18n/context.@api
  // @req FR:i18n/context.extension
  // @req FR:i18n/context.slots
  it("registers the i18n, active, and format slots", () => {
    const context = Genesis.create({ extensions: [new I18nExtension()] });
    expect(context.has(I18nSlots.i18n)).toBe(true);
    expect(context.has(I18nSlots.active)).toBe(true);
    expect(context.has(I18nSlots.format)).toBe(true);
  });

  // @req FR:i18n/context.@ports
  // @req FR:i18n/context.ports.default
  it("reads no setting and drops every warning when no port is provided", async () => {
    const context = Genesis.create({ extensions: [new I18nExtension()] });
    expect(context.get(I18nSlots.config).get("i18n.lang")).toBeUndefined();
    expect(
      context.get(I18nSlots.config).isEnabled("i18n.enablePseudoLoc"),
    ).toBe(false);
    expect(
      context.get(I18nSlots.logger).warn("I18n", "Action", "Code"),
    ).toBeUndefined();
    const instance = await context
      .get(I18nSlots.i18n)
      .init({ en: { App: { title: "Genesis" } } });
    expect(instance.t("App.title")).toBe("Genesis");
  });

  // @req FR:i18n/context.ports.default
  it("keeps a port that an earlier extension provided", () => {
    const logger: I18nLogger = { warn: () => undefined };
    const context = Genesis.create({
      extensions: [
        {
          name: "logging",
          install: (builder) => void builder.provide(I18nSlots.logger, logger),
        },
        new I18nExtension(),
      ],
    });
    expect(context.get(I18nSlots.logger)).toBe(logger);
  });

  // @req FR:i18n/context.isolated
  it("shares no state between two Contexts", async () => {
    const first = TestI18n.create();
    const second = TestI18n.create();
    await first.i18n.init({ en: { App: { title: "Genesis" } } });
    expect(first.active.get()).not.toBeNull();
    expect(second.active.get()).toBeNull();
    expect(first.format).not.toBe(second.format);
  });

  // @req FR:i18n/context.slots
  it("returns the same service on every read from one Context", () => {
    const t = TestI18n.create();
    expect(t.i18n).toBe(t.i18n);
    expect(t.format).toBe(t.format);
  });
});
