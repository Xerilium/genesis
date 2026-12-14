import { describe, expect, it } from "vitest";
import { Genesis } from "../context/genesis.js";
import { ExternalError } from "../errors/app-error.js";
import { ErrorTestContexts, FakeTranslator } from "../test/error-fixtures.js";
import { CatalogKeys } from "./catalog-keys.js";
import { ErrorRegistry, type ErrorLogger } from "./error-registry.js";
import { ErrorRegistryExtension } from "./error-registry-extension.js";
import { ErrorSlots } from "./error-slots.js";
import coreCodes from "./generated/codes.js";

/** A registry with no codes, on its own Context. */
function blank(): ErrorRegistry {
  return new ErrorRegistry(Genesis.create());
}

describe("ErrorRegistry.registerCodes", () => {
  /**
   * @req FR:error-registry/compose.@function
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.merge
   */
  it("exposes registered codes through lookup", () => {
    const errors = blank();
    errors.registerCodes({
      AlphaError: "Alpha happened.",
      BetaError: "Beta happened.",
    });
    expect(errors.lookupMessage("AlphaError")).toBe("Alpha happened.");
    expect(errors.lookupMessage("BetaError")).toBe("Beta happened.");
  });

  /** @req FR:error-registry/compose.merge */
  it("merges subsequent registrations into the composed map", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A." });
    errors.registerCodes({ BetaError: "B." });
    expect(errors.lookupMessage("AlphaError")).toBe("A.");
    expect(errors.lookupMessage("BetaError")).toBe("B.");
  });

  /** @req FR:error-registry/compose.duplicates */
  it("throws synchronously on a duplicate code with a different template", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A." });
    expect(() => errors.registerCodes({ AlphaError: "Different." })).toThrow(
      /duplicate code/i,
    );
  });

  /** @req FR:error-registry/compose.duplicates.idempotent */
  it("is idempotent when the same code+template is registered twice", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A." });
    expect(() => errors.registerCodes({ AlphaError: "A." })).not.toThrow();
    expect(errors.lookupMessage("AlphaError")).toBe("A.");
  });

  /**
   * @req FR:error-registry/compose.@function.lookup
   * @req FR:error-registry/compose.lookup
   */
  it("returns undefined for an unregistered code", () => {
    expect(blank().lookupMessage("UnregisteredCode")).toBeUndefined();
  });

  /** @req FR:error-registry/compose.isolated */
  it("keeps each registry separate from every other registry", () => {
    const first = blank();
    const second = blank();
    first.registerCodes({ AlphaError: "A." });
    expect(second.lookupMessage("AlphaError")).toBeUndefined();
  });

  /**
   * Self-registration contract: Core's generated messages map resolves once
   * registered.
   * @req FR:error-registry/codes.@default-export
   */
  it("Core messages resolve after registering the generated messages map", () => {
    const errors = blank();
    errors.registerCodes(coreCodes.messages);
    expect(errors.lookupMessage("UnhandledError")).toBeDefined();
  });
});

describe("ErrorRegistry.registerMitigations", () => {
  /**
   * @req FR:error-registry/compose.@function.mitigations
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.merge
   */
  it("exposes registered mitigations through lookup", () => {
    const errors = blank();
    errors.registerMitigations({ AlphaError: "Do X.", BetaError: "Do Y." });
    expect(errors.lookupMitigation("AlphaError")).toBe("Do X.");
    expect(errors.lookupMitigation("BetaError")).toBe("Do Y.");
  });

  /** @req FR:error-registry/compose.merge */
  it("merges subsequent registrations into the composed mitigation map", () => {
    const errors = blank();
    errors.registerMitigations({ AlphaError: "Do X." });
    errors.registerMitigations({ BetaError: "Do Y." });
    expect(errors.lookupMitigation("AlphaError")).toBe("Do X.");
    expect(errors.lookupMitigation("BetaError")).toBe("Do Y.");
  });

  /** @req FR:error-registry/compose.duplicates.mitigations */
  it("throws synchronously on a duplicate code with a different mitigation", () => {
    const errors = blank();
    errors.registerMitigations({ AlphaError: "Do X." });
    expect(() =>
      errors.registerMitigations({ AlphaError: "Do something else." }),
    ).toThrow(/duplicate code/i);
  });

  /**
   * @req FR:error-registry/compose.duplicates.idempotent
   * @req FR:error-registry/compose.duplicates.mitigations
   */
  it("is idempotent when the same code+mitigation is registered twice", () => {
    const errors = blank();
    errors.registerMitigations({ AlphaError: "Do X." });
    expect(() =>
      errors.registerMitigations({ AlphaError: "Do X." }),
    ).not.toThrow();
    expect(errors.lookupMitigation("AlphaError")).toBe("Do X.");
  });

  /** @req FR:error-registry/compose.lookup.mitigation */
  it("returns undefined for an unregistered code", () => {
    expect(blank().lookupMitigation("UnregisteredCode")).toBeUndefined();
  });

  /**
   * The message and mitigation registries are independent maps — registering
   * a message MUST NOT be observable as a mitigation.
   * @req FR:error-registry/compose.lookup.mitigation
   */
  it("keeps messages and mitigations in separate maps", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A." });
    expect(errors.lookupMitigation("AlphaError")).toBeUndefined();
  });

  /**
   * Self-registration contract: mirrors the message-registry test above —
   * Core's generated mitigations map resolves once registered.
   * @req FR:error-registry/codes.@default-export
   */
  it("Core mitigations resolve after registering the generated mitigations map", () => {
    const errors = blank();
    errors.registerMitigations(coreCodes.mitigations);
    expect(errors.lookupMitigation("UnhandledError")).toBeDefined();
  });
});

describe("ErrorRegistry.buildCatalog", () => {
  /**
   * @req FR:error-registry/compose.@function.catalog
   */
  it("builds a flat catalog with message under the code and mitigation under its sibling key", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "Alpha happened." });
    errors.registerMitigations({ AlphaError: "Do X." });
    expect(errors.buildCatalog()).toEqual({
      AlphaError: "Alpha happened.",
      [CatalogKeys.mitigation("AlphaError")]: "Do X.",
    });
  });

  /** @req FR:error-registry/compose.@function.catalog */
  it("composes every registered code across multiple registrations", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A.", BetaError: "B." });
    errors.registerMitigations({ AlphaError: "Do X." });
    expect(errors.buildCatalog()).toEqual({
      AlphaError: "A.",
      BetaError: "B.",
      [CatalogKeys.mitigation("AlphaError")]: "Do X.",
    });
  });

  /** @req FR:error-registry/compose.@function.catalog */
  it("returns an empty object when nothing is registered", () => {
    expect(blank().buildCatalog()).toEqual({});
  });

  /**
   * A code with only `registerCodes` run for it (no mitigation)
   * MUST still surface its message — mitigation is additive, never
   * required for a code to appear in the catalog.
   * @req FR:error-registry/compose.@function.catalog
   */
  it("surfaces a code registered with only a message, with no mitigation key", () => {
    const errors = blank();
    errors.registerCodes({ AlphaError: "A." });
    expect(errors.buildCatalog()).toEqual({ AlphaError: "A." });
  });

  /**
   * Mirrors Core's own registration payload — proves the catalog this
   * method derives from the runtime registry carries the SAME text
   * the locale generator writes to `locales/en/errors.json` on disk, for the
   * one code checked here.
   * @req FR:error-registry/compose.@function.catalog
   */
  it("matches Core codes registered via the generated messages/mitigations maps", () => {
    const errors = blank();
    errors.registerCodes(coreCodes.messages);
    errors.registerMitigations(coreCodes.mitigations);
    const catalog = errors.buildCatalog();
    expect(catalog.UnhandledError).toBe(coreCodes.messages.UnhandledError);
    expect(catalog[CatalogKeys.mitigation("UnhandledError")]).toBe(
      coreCodes.mitigations.UnhandledError,
    );
  });
});

describe("ErrorRegistry collaborators", () => {
  /**
   * @req FR:error-registry/compose.@function.collaborators
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/$error-translator
   * @req FR:error-registry/$error-logger
   */
  it("has no locale and a quiet logger when the options give none", () => {
    const errors = blank();
    expect(errors.translator()).toBeUndefined();
    expect(() => {
      errors.logger("Any").warn("Action", undefined, { a: 1 });
      errors.logger("Any").error("Action", new ExternalError("X", "m", "S"));
    }).not.toThrow();
  });

  /**
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.lazy
   */
  it("reads the locale from the options on each call", () => {
    const first = new FakeTranslator({});
    const second = new FakeTranslator({});
    let active = first;
    const errors = new ErrorRegistry(Genesis.create(), {
      translator: () => active,
    });
    expect(errors.translator()).toBe(first);
    active = second;
    expect(errors.translator()).toBe(second);
  });

  /**
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.lazy
   */
  it("asks for one logger for each source and reuses it", () => {
    const sources: string[] = [];
    const logger: ErrorLogger = {
      warn: () => undefined,
      error: () => undefined,
    };
    const errors = new ErrorRegistry(Genesis.create(), {
      logger: (_context, source) => {
        sources.push(source);
        return logger;
      },
    });
    expect(errors.logger("A")).toBe(logger);
    expect(errors.logger("A")).toBe(logger);
    errors.logger("B");
    expect(sources).toEqual(["A", "B"]);
  });
});

describe("ErrorRegistryExtension", () => {
  /**
   * @req FR:error-registry/compose.auto-register
   * @req FR:error-registry/compose.auto-register.mitigations
   */
  it("registers the Core codes and mitigations on the Context", () => {
    const { errors } = ErrorTestContexts.create();
    expect(errors.lookupMessage("UnhandledError")).toBe(
      coreCodes.messages.UnhandledError,
    );
    expect(errors.lookupMitigation("UnhandledError")).toBe(
      coreCodes.mitigations.UnhandledError,
    );
  });

  /**
   * @req FR:error-registry/compose.slot
   * @req FR:error-registry/compose.@api
   */
  it("provides the registry in its slot, built once for the Context", () => {
    const context = Genesis.create({
      extensions: [new ErrorRegistryExtension()],
    });
    expect(context.get(ErrorSlots.registry)).toBe(
      context.get(ErrorSlots.registry),
    );
  });

  /** @req FR:error-registry/compose.isolated */
  it("builds a separate registry for each Context", () => {
    const extension = new ErrorRegistryExtension();
    const first = Genesis.create({ extensions: [extension] });
    const second = Genesis.create({ extensions: [extension] });
    first.get(ErrorSlots.registry).registerCodes({ OnlyHere: "Only here." });
    expect(
      second.get(ErrorSlots.registry).lookupMessage("OnlyHere"),
    ).toBeUndefined();
  });
});
