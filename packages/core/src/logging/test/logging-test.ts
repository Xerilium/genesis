import type { Context } from "../../context/context.js";
import { TestContext } from "../../test/test-context.js";
import { LoggingExtension, type LoggingOptions } from "../logging-extension.js";

/** Builds a fresh Context with logging installed. */
export class LoggingTest {
  static context(options?: LoggingOptions): Context {
    return TestContext.create({
      year: 2000,
      extensions: [new LoggingExtension(options)],
    });
  }
}
