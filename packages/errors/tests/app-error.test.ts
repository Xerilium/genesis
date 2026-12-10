import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { AppError, ExternalError, configureErrors } from "../src/index.js";
import { makeCatalog, makeLocalizer, makeLogger } from "./test-helpers.js";

const catalog = makeCatalog(
  {
    SampleSimple: "It failed.",
    SampleRequestFailed: "Request failed with status {status}.",
    SamplePair: "Move {from} to {to}.",
  },
  {
    SampleSimple: "1. Try again.",
    SampleRequestFailed: "Check the {object-id} value.",
  },
);

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  configureErrors();
  vi.restoreAllMocks();
});

describe("AppError.create", () => {
  // @req FR:error-handling/error.@factory
  // @req FR:error-handling/error.lookup
  // @req FR:error-handling/error.catalog
  // @req FR:error-handling/$app-error
  // @req FR:error-handling/$catalog
  it("reads the message and next steps from the catalog", () => {
    configureErrors({ catalog });
    const error = AppError.create("SampleSimple");
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("SampleSimple");
    expect(error.message).toBe("It failed.");
    expect(error.name).toBe("AppError");
    // @req FR:error-handling/error.mitigation
    expect(error.mitigation).toBe("1. Try again.");
  });

  // @req FR:error-handling/error.lookup
  // @req FR:error-handling/error.input
  it("fills placeholders from params and keeps the options", () => {
    configureErrors({ catalog });
    const inner = new ExternalError("Boom", "boom", "api");
    const exception = new Error("raw");
    const error = AppError.create(
      "SampleRequestFailed",
      { status: 403 },
      {
        source: "client",
        correlationId: "c-1",
        exception,
        innerError: inner,
        detail: "raw text",
      },
    );
    expect(error.message).toBe("Request failed with status 403.");
    expect(error.source).toBe("client");
    expect(error.correlationId).toBe("c-1");
    expect(error.exception).toBe(exception);
    expect(error.innerError).toBe(inner);
    expect(error.detail).toBe("raw text");
  });

  // @req FR:error-handling/error.input
  it("takes options as the second argument for a code with no placeholders", () => {
    configureErrors({ catalog });
    expect(AppError.create("SampleSimple", { source: "svc" }).source).toBe(
      "svc",
    );
  });

  // @req FR:error-handling/error.typed.open
  it("accepts any string code while no package extends the registry types", () => {
    configureErrors({ catalog });
    const code: string = "SampleSimple";
    expect(AppError.create(code).code).toBe(code);
  });

  // @req FR:error-handling/error.detail
  it("carries detail as given", () => {
    configureErrors({ catalog });
    expect(
      AppError.create("SampleSimple", { detail: "user data" }).detail,
    ).toBe("user data");
  });

  // @req FR:error-handling/error.unregistered
  it("throws for a code that no catalog holds", () => {
    configureErrors({ catalog });
    expect(() => AppError.create("Nope")).toThrow(/"Nope" is not registered/);
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it("throws when params are absent", () => {
    configureErrors({ catalog });
    expect(() => AppError.create("SampleRequestFailed")).toThrow(
      /requires params/,
    );
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it("throws when a param is missing", () => {
    configureErrors({ catalog });
    expect(() => AppError.create("SamplePair", { from: "a" })).toThrow(
      /missing param "to"/,
    );
  });

  // @req FR:error-handling/error.mitigation.missing
  it("leaves mitigation undefined when the catalog holds none", () => {
    configureErrors({ catalog });
    expect(
      AppError.create("SamplePair", { from: "a", to: "b" }).mitigation,
    ).toBeUndefined();
  });
});

describe("built-in catalog", () => {
  // @req FR:error-handling/error.catalog.default
  it("holds ErrorUnhandled with no configuration", () => {
    const error = AppError.create("ErrorUnhandled");
    expect(error.message).toBe("Something went wrong.");
    expect(error.mitigation).toContain("Reload");
  });

  // @req FR:error-handling/error.catalog.builtin-fallback
  it("serves a built-in code when the configured catalog lacks it", () => {
    configureErrors({ catalog });
    const error = AppError.create("ErrorUnhandled");
    expect(error.message).toBe("Something went wrong.");
    expect(error.mitigation).toContain("Reload");
  });
});

describe("localizer", () => {
  // @req FR:error-handling/error.lookup.i18n-first
  // @req FR:error-handling/$localizer
  it("resolves the message through the localizer first", () => {
    configureErrors({
      catalog,
      localizer: makeLocalizer({
        SampleRequestFailed: "Status {status} here.",
      }),
    });
    expect(AppError.create("SampleRequestFailed", { status: 5 }).message).toBe(
      "Status 5 here.",
    );
  });

  // @req FR:error-handling/error.lookup.bundled-fallback.no-localizer
  it("uses the English template when no localizer is set", () => {
    const logger = makeLogger();
    configureErrors({ catalog, logger });
    expect(AppError.create("SampleSimple").message).toBe("It failed.");
    expect(logger.warn).not.toHaveBeenCalled();
  });

  // @req FR:error-handling/error.lookup.bundled-fallback.missing-entry
  // @req FR:error-handling/error.lookup.bundled-fallback.warn
  // @req FR:error-handling/error.lookup.bundled-fallback
  it("falls back and warns when the localizer has no entry", () => {
    const logger = makeLogger();
    configureErrors({ catalog, logger, localizer: makeLocalizer({}) });
    expect(AppError.create("SampleSimple").message).toBe("It failed.");
    expect(logger.warn).toHaveBeenCalledWith(
      "ResolveTemplate",
      expect.objectContaining({
        code: "SampleSimple",
        reason: "CatalogMissingCode",
        language: "xx",
      }),
    );
  });

  // @req FR:error-handling/error.lookup.bundled-fallback.non-string
  it("falls back and warns when the localizer returns a non-string", () => {
    const logger = makeLogger();
    configureErrors({
      catalog,
      logger,
      localizer: makeLocalizer({ SampleSimple: { a: 1 } }),
    });
    expect(AppError.create("SampleSimple").message).toBe("It failed.");
    expect(logger.warn).toHaveBeenCalledWith(
      "ResolveTemplate",
      expect.objectContaining({
        reason: "CatalogValueNotString",
        resolvedType: "object",
      }),
    );
  });

  // @req FR:error-handling/error.lookup.canonical-partition
  it("decides formatted codes from the English template", () => {
    configureErrors({
      catalog,
      localizer: makeLocalizer({ SampleRequestFailed: "No placeholder here." }),
    });
    expect(AppError.create("SampleRequestFailed", { status: 1 }).message).toBe(
      "No placeholder here.",
    );
    expect(() => AppError.create("SampleRequestFailed")).toThrow(
      /requires params/,
    );
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail
  // @req FR:error-handling/error.lookup.placeholder-soft-fail.warn
  it("uses the English template and warns when a localized placeholder is renamed", () => {
    const logger = makeLogger();
    configureErrors({
      catalog,
      logger,
      localizer: makeLocalizer({ SampleRequestFailed: "Estado {code}." }),
    });
    expect(AppError.create("SampleRequestFailed", { status: 7 }).message).toBe(
      "Request failed with status 7.",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "InterpolateTemplate",
      expect.objectContaining({ reason: "CatalogPlaceholderMismatch" }),
    );
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail
  it("lets a localized template drop a placeholder without a warning", () => {
    const logger = makeLogger();
    configureErrors({
      catalog,
      logger,
      localizer: makeLocalizer({ SamplePair: "Move {from}." }),
    });
    expect(AppError.create("SamplePair", { from: "a", to: "b" }).message).toBe(
      "Move a.",
    );
    expect(logger.warn).not.toHaveBeenCalled();
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it("throws when params are incomplete for the localized template too", () => {
    configureErrors({
      catalog,
      localizer: makeLocalizer({ SamplePair: "Mover {from} a {to}." }),
    });
    expect(() => AppError.create("SamplePair", { from: "a" })).toThrow(
      /missing param "to"/,
    );
  });

  // @req FR:error-handling/error.mitigation.i18n-first
  it("resolves next steps through the localizer with the _mitigation key", () => {
    configureErrors({
      catalog,
      localizer: makeLocalizer({
        SampleSimple_mitigation: "1. Intente de nuevo.",
      }),
    });
    expect(AppError.create("SampleSimple").mitigation).toBe(
      "1. Intente de nuevo.",
    );
  });

  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("falls back to the English next steps with the same warning", () => {
    const logger = makeLogger();
    configureErrors({
      catalog,
      logger,
      localizer: makeLocalizer({ SampleSimple_mitigation: 4 }),
    });
    expect(AppError.create("SampleSimple").mitigation).toBe("1. Try again.");
    expect(logger.warn).toHaveBeenCalledWith(
      "ResolveMitigation",
      expect.objectContaining({ reason: "CatalogValueNotString" }),
    );
  });

  // @req FR:error-handling/error.mitigation.no-interpolation
  // @req FR:error-handling/error.mitigation.no-interpolation.literal-braces
  it("keeps a {name}-shaped value in next steps unchanged", () => {
    configureErrors({ catalog });
    const error = AppError.create("SampleRequestFailed", {
      status: 1,
      "object-id": "x",
    });
    expect(error.mitigation).toBe("Check the {object-id} value.");
  });
});

describe("ExternalError", () => {
  // @req FR:error-handling/error.@external
  // @req FR:error-handling/$external-error
  // @req FR:error-handling/error.lookup.external
  it("carries the external code, message, and source as given", () => {
    const error = new ExternalError(
      "Throttled",
      "Slow down {now}",
      "billing-api",
      {
        correlationId: "r-9",
        detail: "raw",
      },
    );
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("ExternalError");
    expect(error.code).toBe("Throttled");
    expect(error.message).toBe("Slow down {now}");
    expect(error.source).toBe("billing-api");
    expect(error.correlationId).toBe("r-9");
    expect(error.detail).toBe("raw");
  });

  // @req FR:error-handling/error.mitigation.external
  it("carries no mitigation", () => {
    configureErrors({
      catalog: makeCatalog({ Throttled: "x" }, { Throttled: "y" }),
    });
    expect(new ExternalError("Throttled", "m", "s").mitigation).toBeUndefined();
  });

  // @req FR:error-handling/error.input
  it("can be the inner error of an AppError", () => {
    configureErrors({ catalog });
    const inner = new ExternalError("Boom", "boom", "api");
    expect(
      AppError.create("SampleSimple", { innerError: inner }).innerError,
    ).toBe(inner);
  });
});

describe("configureErrors", () => {
  // @req FR:error-handling/error.@configure
  // @req FR:error-handling/error.reset
  it("restores every default when called with no argument", () => {
    configureErrors({ catalog });
    expect(AppError.create("SampleSimple").code).toBe("SampleSimple");
    configureErrors();
    expect(() => AppError.create("SampleSimple")).toThrow(/not registered/);
  });

  // @req FR:error-handling/error.logger
  // @req FR:error-handling/$logger
  it("sends fallback warnings to the configured logger", () => {
    const logger = makeLogger();
    configureErrors({ catalog, logger, localizer: makeLocalizer({}) });
    AppError.create("SampleSimple");
    expect(logger.warn).toHaveBeenCalledTimes(2);
  });

  // @req FR:error-handling/error.logger.default
  it("sends warnings to the console when no logger is configured", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    configureErrors({ catalog, localizer: makeLocalizer({}) });
    AppError.create("SampleSimple");
    expect(warn).toHaveBeenCalledWith(
      "ResolveTemplate",
      expect.objectContaining({ code: "SampleSimple" }),
    );
  });
});

describe("default logger", () => {
  // @req FR:error-handling/error.detail.no-log
  it("omits detail and exception from the console record", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { consoleLogger } = await import("../src/console-logger.js");
    const inner = new ExternalError("Inner", "inner", "api");
    const error = new ExternalError("Boom", "boom", "api", {
      detail: "user@example.com",
      exception: new Error("secret"),
      innerError: inner,
      correlationId: "c",
    });
    consoleLogger.error("Act", error, { extra: 1 });
    const record = spy.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(JSON.stringify(record)).not.toContain("user@example.com");
    expect(JSON.stringify(record)).not.toContain("secret");
    expect(record).toMatchObject({
      code: "Boom",
      source: "api",
      innerCode: "Inner",
      extra: 1,
    });
    consoleLogger.warn("W");
    expect(console.error).toHaveBeenCalled();
  });
});

describe("package shape", () => {
  const root = join(import.meta.dirname, "..");

  function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? sources(path) : [path];
    });
  }

  // @req FR:error-handling/error.@package
  // @req FR:error-handling/unhandled.@react
  it("exports the root and the react entry", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(pkg.name).toBe("@xerilium/genesis-errors");
    expect(Object.keys(pkg.exports)).toEqual([".", "./react"]);
  });

  // @req FR:error-handling/unhandled.peer
  it("declares React as an optional peer dependency", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(pkg.peerDependencies.react).toBeDefined();
    expect(pkg.peerDependenciesMeta.react.optional).toBe(true);
  });

  it("imports no content package and no React outside ./react", () => {
    const files = sources(join(root, "src")).filter(
      (f) =>
        /\.tsx?$/.test(f) && !f.includes(".test.") && !f.includes("/react/"),
    );
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/from '(react|@xerilium\/)/);
    }
  });
});
