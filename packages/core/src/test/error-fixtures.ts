import type { Context } from "../context/context.js";
import { ErrorRegistryExtension } from "../error-registry/error-registry-extension.js";
import type {
  ErrorLogger,
  ErrorRegistry,
  ErrorTranslator,
} from "../error-registry/error-registry.js";
import { ErrorSlots } from "../error-registry/error-slots.js";
import type { AppError } from "../errors/app-error.js";
import { TestContext } from "./test-context.js";

// Test-only codes. They type `AppError.create` in tests for a formatted and a simple code.
declare module "../error-registry/registered-error-codes.js" {
  interface RegisteredErrorCodes {
    WidgetFailed: { status: number };
    WidgetOffline: never;
  }
}

/** A locale that serves a fixed catalog. Stands in for the i18n area. */
export class FakeTranslator implements ErrorTranslator {
  readonly language = "en";
  readonly calls: { key: string; options?: Record<string, unknown> }[] = [];

  constructor(public catalog: Record<string, unknown>) {}

  exists(key: string): boolean {
    return key in this.catalog;
  }

  t(key: string, options?: Record<string, unknown>): unknown {
    this.calls.push({ key, options });
    return this.catalog[key];
  }
}

export interface LoggedRecord {
  level: "warn" | "error";
  source: string;
  action: string;
  error?: AppError;
  data?: Record<string, unknown>;
}

/** A logger that adds every record to a shared list, with the source it was asked for. */
export class RecordingLogger implements ErrorLogger {
  constructor(
    private readonly source: string,
    private readonly records: LoggedRecord[],
  ) {}

  warn(
    action: string,
    error: AppError | undefined,
    data?: Record<string, unknown>,
  ): void {
    this.records.push({
      level: "warn",
      source: this.source,
      action,
      error,
      data,
    });
  }

  error(action: string, error: AppError): void {
    this.records.push({ level: "error", source: this.source, action, error });
  }
}

export interface ErrorTestOptions {
  translator?: ErrorTranslator;
  /** Collects every record that any source logs. */
  records?: LoggedRecord[];
}

export interface ErrorTestContext {
  context: Context;
  errors: ErrorRegistry;
}

/** Builds a fresh Context with the error registry and the test codes. */
export class ErrorTestContexts {
  static create(options: ErrorTestOptions = {}): ErrorTestContext {
    const { translator, records } = options;
    const context = TestContext.create({
      year: 2026,
      extensions: [
        new ErrorRegistryExtension({
          translator: translator ? () => translator : undefined,
          logger: records
            ? (_context, source) => new RecordingLogger(source, records)
            : undefined,
        }),
      ],
    });
    const errors = context.get(ErrorSlots.registry);
    errors.registerCodes({
      WidgetFailed: "Could not load the widget (HTTP {status}).",
      WidgetOffline: "The widget is offline.",
    });
    errors.registerMitigations({ WidgetOffline: "Reconnect the widget." });
    return { context, errors };
  }
}
