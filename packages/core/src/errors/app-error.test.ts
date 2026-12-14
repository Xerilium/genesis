import { describe, expect, it } from "vitest";
import { ErrorRegistry } from "../error-registry/error-registry.js";
import {
  ErrorTestContexts,
  FakeTranslator,
  type LoggedRecord,
} from "../test/error-fixtures.js";
import { AppError, ExternalError } from "./app-error.js";

const MITIGATION_START = "1. Reload the page and try again.";

describe("AppError.create (canonical factory)", () => {
  const { errors } = ErrorTestContexts.create();

  /**
   * @req FR:error-handling/error.@class
   * @req FR:error-handling/error.@factory
   * @req FR:error-handling/error.output
   * @req FR:error-handling/error.input
   * @req FR:error-handling/error.lookup
   */
  it("looks up the message from the registry for a simple code", () => {
    const err = AppError.create(errors, "UnhandledError");
    expect(err.code).toBe("UnhandledError");
    expect(err.message).toBe("Something went wrong.");
  });

  // @req FR:error-handling/error.@factory
  it("builds the same error from the registry factory", () => {
    const err = errors.create("WidgetFailed", { status: 404 });
    expect(err).toBeInstanceOf(AppError);
    expect(err.message).toContain("404");
  });

  // @req FR:error-handling/error.unregistered
  it("throws when the code has not been registered", () => {
    const { context } = ErrorTestContexts.create();
    const empty = new ErrorRegistry(context);
    expect(() => AppError.create(empty, "UnhandledError")).toThrow(
      /is not registered/,
    );
  });

  // @req FR:error-handling/error.input
  // @req FR:error-handling/error.lookup
  it("interpolates registry placeholders from the params object for a formatted code", () => {
    const err = AppError.create(errors, "WidgetFailed", { status: 403 });
    expect(err.code).toBe("WidgetFailed");
    expect(err.message).toContain("403");
  });

  // @req FR:error-handling/error.input
  it("stores optional exception", () => {
    const cause = new Error("network error");
    const err = AppError.create(errors, "WidgetOffline", { exception: cause });
    expect(err.exception).toBe(cause);
  });

  // @req FR:error-handling/error.input
  it("stores optional innerError", () => {
    const inner = AppError.create(errors, "UnhandledError");
    const err = AppError.create(errors, "WidgetOffline", { innerError: inner });
    expect(err.innerError).toBe(inner);
  });

  // @req FR:error-handling/error.detail
  it("stores optional display-only detail", () => {
    const err = AppError.create(errors, "UnhandledError", {
      detail: "Query error: column 'Total' not found",
    });
    expect(err.detail).toBe("Query error: column 'Total' not found");
  });

  // @req FR:error-handling/error.detail
  it("has undefined detail when not provided", () => {
    expect(AppError.create(errors, "UnhandledError").detail).toBeUndefined();
  });

  // @req FR:error-handling/error.input
  it("has undefined exception and innerError when not provided", () => {
    const err = AppError.create(errors, "UnhandledError");
    expect(err.exception).toBeUndefined();
    expect(err.innerError).toBeUndefined();
  });

  // @req FR:error-handling/$app-error
  it("is an instance of Error", () => {
    expect(AppError.create(errors, "UnhandledError")).toBeInstanceOf(Error);
  });

  // @req FR:error-handling/$app-error
  it("is an instance of AppError", () => {
    expect(AppError.create(errors, "UnhandledError")).toBeInstanceOf(AppError);
  });

  // @req FR:error-handling/$app-error
  it("has no fields beyond the documented $app-error shape", () => {
    const err = AppError.create(errors, "UnhandledError");
    const ownKeys = Object.getOwnPropertyNames(err).filter(
      (k) => k !== "stack",
    );
    expect(ownKeys.sort()).toEqual(
      [
        "code",
        "correlationId",
        "detail",
        "exception",
        "innerError",
        "message",
        "mitigation",
        "name",
        "source",
      ].sort(),
    );
  });

  // @req FR:error-handling/error.input
  it("leaves source unset when not provided — no product-domain default", () => {
    expect(AppError.create(errors, "UnhandledError").source).toBeUndefined();
  });

  // @req FR:error-handling/error.input
  it("stores an explicit source when provided", () => {
    expect(
      AppError.create(errors, "UnhandledError", { source: "Upstream" }).source,
    ).toBe("Upstream");
  });

  // @req FR:error-handling/$app-error
  it("stores an optional correlationId", () => {
    const err = AppError.create(errors, "UnhandledError", {
      correlationId: "abc-123",
    });
    expect(err.correlationId).toBe("abc-123");
  });

  // @req FR:error-handling/$app-error
  it("correlationId is undefined when not provided", () => {
    expect(
      AppError.create(errors, "UnhandledError").correlationId,
    ).toBeUndefined();
  });

  // @req FR:error-handling/error.input
  it("accepts a non-Error exception (string, plain object, anything else JS may throw)", () => {
    const thrown = { weird: "shape" };
    const err = AppError.create(errors, "UnhandledError", {
      exception: thrown,
    });
    expect(err.exception).toBe(thrown);
  });

  // @req FR:error-handling/error.lookup
  it("passes options through when a formatted code is supplied with params + options", () => {
    const inner = AppError.create(errors, "UnhandledError");
    const err = AppError.create(
      errors,
      "WidgetFailed",
      { status: 500 },
      { innerError: inner, source: "Upstream" },
    );
    expect(err.message).toContain("500");
    expect(err.innerError).toBe(inner);
    expect(err.source).toBe("Upstream");
  });
});

describe("AppError constructor (back-compat path used by ExternalError)", () => {
  // @req FR:error-handling/error.@class
  it("remains callable directly; behavior matches the factory", () => {
    const { errors } = ErrorTestContexts.create();
    const fromCtor = new AppError(errors, "UnhandledError");
    const fromFactory = AppError.create(errors, "UnhandledError");
    expect(fromCtor.code).toBe(fromFactory.code);
    expect(fromCtor.message).toBe(fromFactory.message);
    expect(fromCtor.source).toBe(fromFactory.source);
  });
});

describe("AppError message resolution", () => {
  // @req FR:error-handling/error.lookup.bundled-fallback
  // @req FR:error-handling/error.lookup.bundled-fallback.no-locale
  it("uses the bundled English template when no locale is active", () => {
    const { errors } = ErrorTestContexts.create();
    expect(AppError.create(errors, "UnhandledError").message).toBe(
      "Something went wrong.",
    );
  });

  // @req FR:error-handling/error.lookup
  // @req FR:error-handling/error.lookup.i18n-first
  it("resolves the template via the active locale when one is set", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError: "Localized fallback message.",
      }),
    });
    expect(AppError.create(errors, "UnhandledError").message).toBe(
      "Localized fallback message.",
    );
  });

  /**
   * @req FR:error-handling/error.lookup
   * @req FR:error-handling/error.lookup.bundled-fallback
   * @req FR:error-handling/error.lookup.bundled-fallback.missing-entry
   */
  it("falls back to the bundled template when the active catalog lacks the code", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({}),
    });
    expect(AppError.create(errors, "UnhandledError").message).toBe(
      "Something went wrong.",
    );
  });

  // @req FR:error-handling/error.lookup
  it("interpolates {name} placeholders on the resolved (post-locale) template for formatted codes", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        WidgetFailed: "Widgets could not be loaded (HTTP {status}).",
      }),
    });
    const err = AppError.create(errors, "WidgetFailed", { status: 503 });
    expect(err.message).toBe("Widgets could not be loaded (HTTP 503).");
  });

  it("collects a repeated placeholder once and interpolates every occurrence", () => {
    // A localized template that repeats {status} exercises the dedupe branch in
    // `extractPlaceholderNames` (the name is collected once) while interpolation still
    // fills every occurrence.
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        WidgetFailed: "HTTP {status} — request returned {status}.",
      }),
    });
    const err = AppError.create(errors, "WidgetFailed", { status: 503 });
    expect(err.message).toBe("HTTP 503 — request returned 503.");
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it("throws when a formatted code is constructed with params missing a required placeholder", () => {
    // WidgetFailed has a {status} placeholder; supplying empty params surfaces the gap loudly.
    // Cast through unknown to bypass the per-code typing — runtime guard is what we are testing.
    const { errors } = ErrorTestContexts.create();
    expect(() =>
      AppError.create(
        errors,
        "WidgetFailed",
        {} as unknown as { status: number },
      ),
    ).toThrow(/missing param "status"/);
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it('throws "missing param" when a required placeholder value is null (no silent "null" rendering)', () => {
    // `String(null)` returns "null", which would silently ship to the UI. The guard treats
    // null the same as undefined so the gap surfaces loudly instead.
    const { errors } = ErrorTestContexts.create();
    expect(() =>
      AppError.create(errors, "WidgetFailed", {
        status: null as unknown as number,
      }),
    ).toThrow(/missing param "status"/);
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  it('throws a clear "requires params" error when a formatted code is constructed without params', () => {
    // Direct constructor invocation lets us bypass the factory's per-code typing and supply
    // `undefined` where params are required — the runtime guard must surface a clear message
    // rather than a generic TypeError. ExternalError relies on this overload typing.
    const { errors } = ErrorTestContexts.create();
    expect(
      () =>
        new AppError(
          errors,
          "WidgetFailed",
          undefined as unknown as { status: number },
        ),
    ).toThrow(/requires params/);
  });

  // @req FR:error-handling/error.lookup
  // @req FR:error-handling/error.lookup.canonical-partition
  it("partitions formatted vs simple from the canonical registry template, not the localized catalog", () => {
    // The active catalog loses the placeholder. The canonical bundled template still
    // carries {status}, so the constructor MUST treat the code as formatted and consume
    // the second positional arg as params, not options.
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        WidgetFailed: "Widgets could not be loaded.",
      }),
    });
    const err = AppError.create(errors, "WidgetFailed", { status: 503 });
    // The resolved message has no placeholder to interpolate, so no `{status}` substitution
    // happens — but the formatted code-path was taken, so source defaults correctly and the
    // call does not throw.
    expect(err.message).toBe("Widgets could not be loaded.");
    expect(err.code).toBe("WidgetFailed");
  });

  // @req FR:error-handling/error.lookup.bundled-fallback
  // @req FR:error-handling/error.lookup.bundled-fallback.non-string
  it("falls back to the bundled template when the catalog code resolves to a non-string", () => {
    // The key EXISTS (so the missing-key branch is skipped) but `t()` yields a non-string.
    // Proves a non-string can never reach `template.replace`. The branch defends against
    // config changes (e.g. `returnObjects: true`) or library updates.
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({ UnhandledError: { nested: "oops" } }),
    });
    expect(AppError.create(errors, "UnhandledError").message).toBe(
      "Something went wrong.",
    );
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail
  it("soft-fails to the canonical template when a localized template renames a placeholder", () => {
    // Translator typo / placeholder rename: canonical carries {status} but the localized
    // value uses {code}. interpolate would otherwise throw "missing param 'code'" during
    // an already-degraded path. Soft-fail uses the canonical (English) template so the
    // throw is reserved for caller-supplied params being absent.
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        WidgetFailed: "Widgets could not be loaded (HTTP {code}).",
      }),
    });
    const err = AppError.create(errors, "WidgetFailed", { status: 503 });
    // Canonical English carries {status}, so soft-fail kicks in and interpolates 503
    // into the canonical (bundled) template.
    expect(err.message).toBe("Could not load the widget (HTTP 503).");
  });
});

describe("AppError fallback warnings", () => {
  // @req FR:error-handling/error.lookup.bundled-fallback.warn
  it("warns when the active catalog has no entry for the code", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({}),
      records,
    });

    AppError.create(errors, "UnhandledError");

    expect(records.filter((r) => r.action === "ResolveTemplate")).toHaveLength(
      1,
    );
    expect(records.find((r) => r.action === "ResolveTemplate")).toMatchObject({
      level: "warn",
      source: "AppError",
      data: { code: "UnhandledError", reason: "CatalogMissingCode" },
    });
  });

  // @req FR:error-handling/error.lookup.bundled-fallback.warn
  it("warns when the catalog value is not a string", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({ UnhandledError: { nested: "oops" } }),
      records,
    });

    AppError.create(errors, "UnhandledError");

    expect(records.find((r) => r.action === "ResolveTemplate")).toMatchObject({
      level: "warn",
      source: "AppError",
      data: {
        code: "UnhandledError",
        reason: "CatalogValueNotString",
        resolvedType: "object",
      },
    });
  });

  // @req FR:error-handling/error.lookup.bundled-fallback.warn
  it("does not warn when the catalog resolves the code", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError: "Localized.",
        UnhandledError_mitigation: "Localized fix.",
      }),
      records,
    });

    expect(AppError.create(errors, "UnhandledError").message).toBe(
      "Localized.",
    );

    expect(records).toEqual([]);
  });

  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("warns with the same shape when a mitigation falls back", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError: "Localized.",
        UnhandledError_mitigation: { nested: "oops" },
      }),
      records,
    });

    expect(AppError.create(errors, "UnhandledError").mitigation).toContain(
      MITIGATION_START,
    );

    expect(records.find((r) => r.action === "ResolveMitigation")).toMatchObject(
      {
        level: "warn",
        source: "AppError",
        data: { code: "UnhandledError", reason: "CatalogValueNotString" },
      },
    );
  });

  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("warns when the catalog has no mitigation key", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({ UnhandledError: "Localized." }),
      records,
    });

    AppError.create(errors, "UnhandledError");

    expect(records.find((r) => r.action === "ResolveMitigation")).toMatchObject(
      {
        data: { code: "UnhandledError", reason: "CatalogMissingCode" },
      },
    );
  });

  // @req FR:error-handling/error.lookup.placeholder-soft-fail
  // @req FR:error-handling/error.lookup.placeholder-soft-fail.warn
  it("warns when it falls back to the English template for a dropped placeholder", () => {
    const records: LoggedRecord[] = [];
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        WidgetFailed: "Widgets could not be loaded (HTTP {code}).",
      }),
      records,
    });

    AppError.create(errors, "WidgetFailed", { status: 503 });

    expect(records.map((r) => r.data)).toContainEqual(
      expect.objectContaining({
        code: "WidgetFailed",
        reason: "CatalogPlaceholderMismatch",
        canonicalPlaceholders: ["status"],
        localizedPlaceholders: ["code"],
      }),
    );
  });
});

describe("AppError mitigation resolution", () => {
  // @req FR:error-handling/error.mitigation
  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("uses the bundled English mitigation when no locale is active", () => {
    const { errors } = ErrorTestContexts.create();
    expect(AppError.create(errors, "UnhandledError").mitigation).toContain(
      MITIGATION_START,
    );
  });

  // @req FR:error-handling/error.mitigation
  // @req FR:error-handling/error.mitigation.i18n-first
  it("resolves mitigation via the active locale when one is set", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError: "Something went wrong.",
        UnhandledError_mitigation: "Localized fix.",
      }),
    });
    expect(AppError.create(errors, "UnhandledError").mitigation).toBe(
      "Localized fix.",
    );
  });

  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("falls back to the bundled mitigation when the active catalog lacks the mitigation key", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({}),
    });
    expect(AppError.create(errors, "UnhandledError").mitigation).toContain(
      MITIGATION_START,
    );
  });

  // @req FR:error-handling/error.mitigation.bundled-fallback
  it("falls back to the bundled mitigation when the mitigation key resolves to a non-string", () => {
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError_mitigation: { nested: "oops" },
      }),
    });
    expect(AppError.create(errors, "UnhandledError").mitigation).toContain(
      MITIGATION_START,
    );
  });

  // @req FR:error-handling/error.mitigation.missing
  it("leaves mitigation undefined when the registry holds none for the code", () => {
    const { errors } = ErrorTestContexts.create();
    expect(
      AppError.create(errors, "WidgetFailed", { status: 500 }).mitigation,
    ).toBeUndefined();
  });

  // @req FR:error-handling/error.mitigation.no-interpolation
  it("never interpolates {name}-shaped markers in mitigation text — they pass through verbatim", () => {
    // A localized mitigation carrying a literal `{object-id}`-style marker (meant for the
    // reader to replace by hand) must reach `.mitigation` unchanged, and constructing a
    // SIMPLE (no-params) code carrying such a marker must not throw the way un-satisfied
    // `message` interpolation would.
    const { errors } = ErrorTestContexts.create({
      translator: new FakeTranslator({
        UnhandledError: "Something went wrong.",
        UnhandledError_mitigation: "Run 'grant access ({object-id})'.",
      }),
    });
    const err = AppError.create(errors, "UnhandledError");
    expect(err.mitigation).toBe("Run 'grant access ({object-id})'.");
  });

  // @req FR:error-handling/error.mitigation.no-interpolation
  it("asks the locale not to nest or interpolate mitigation text", () => {
    // A locale library may run its own nesting syntax (`$t(...)`) on the resolved value.
    // Mitigation text must survive as written, so AppError turns nesting off.
    const translator = new FakeTranslator({
      UnhandledError: "Something went wrong.",
      UnhandledError_mitigation: "Run: $t(UnhandledError)",
    });
    const { errors } = ErrorTestContexts.create({ translator });
    const err = AppError.create(errors, "UnhandledError");
    expect(err.mitigation).toBe("Run: $t(UnhandledError)");
    expect(
      translator.calls.find((c) => c.key === "UnhandledError_mitigation")
        ?.options,
    ).toEqual({
      interpolation: { skipOnVariables: true },
      nest: false,
    });
  });

  // @req FR:error-handling/$external-error
  // @req FR:error-handling/external.mitigation
  it("ExternalError never carries a mitigation", () => {
    const err = new ExternalError(
      "E1001",
      "The caller is not allowed to read this item.",
      "Upstream",
    );
    expect(err.mitigation).toBeUndefined();
  });
});

describe("ExternalError", () => {
  /**
   * @req FR:error-handling/external.@class
   * @req FR:error-handling/external.input
   * @req FR:error-handling/external.output
   * @req FR:error-handling/$external-error
   * @req FR:error-handling/external.message
   */
  it("carries the external system code, message, and source as-is", () => {
    const err = new ExternalError(
      "E1001",
      "The caller is not allowed to read this item.",
      "Upstream",
    );
    expect(err.code).toBe("E1001");
    expect(err.message).toBe("The caller is not allowed to read this item.");
    expect(err.source).toBe("Upstream");
  });

  // @req FR:error-handling/external.base
  it("is an instance of AppError so it can nest as an innerError", () => {
    const { errors } = ErrorTestContexts.create();
    const ext = new ExternalError("SomeCode", "msg", "Upstream");
    expect(ext).toBeInstanceOf(AppError);
    expect(ext).toBeInstanceOf(ExternalError);
    const outer = AppError.create(
      errors,
      "WidgetFailed",
      { status: 500 },
      { innerError: ext },
    );
    expect(outer.innerError).toBe(ext);
  });

  // @req FR:error-handling/$external-error
  it("stores optional exception and innerError", () => {
    const { errors } = ErrorTestContexts.create();
    const cause = new Error("raw");
    const inner = AppError.create(errors, "UnhandledError");
    const err = new ExternalError("X", "m", "Upstream", {
      exception: cause,
      innerError: inner,
    });
    expect(err.exception).toBe(cause);
    expect(err.innerError).toBe(inner);
  });

  // @req FR:error-handling/external.@class
  it("uses ExternalError as its name (distinguishes from AppError in telemetry)", () => {
    expect(new ExternalError("X", "m", "Upstream").name).toBe("ExternalError");
  });
});

describe("AppError isolation", () => {
  // @req FR:error-handling/error.registry
  it("reads codes from the registry it is given, never from another Context", () => {
    const first = ErrorTestContexts.create();
    const second = ErrorTestContexts.create();
    first.errors.registerCodes({ OnlyHere: "Only in the first." });
    expect(first.errors.lookupMessage("OnlyHere")).toBe("Only in the first.");
    expect(second.errors.lookupMessage("OnlyHere")).toBeUndefined();
  });
});
