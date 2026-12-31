import type { ActionModifier, LogProvider, LogRecord } from "../types.js";

const SEVERE: readonly ActionModifier[] = ["warning", "error", "fail"];

/** @req FR:logging/providers.console */
export class ConsoleProvider implements LogProvider {
  readonly #errorsOnly: boolean;
  /** @req FR:logging/providers.console.unredacted */
  readonly unredacted: boolean;
  /** @req FR:logging/providers.console.errors-only.accepts */
  readonly accepts?: (record: LogRecord) => boolean;

  constructor(options: { errorsOnly?: boolean } = {}) {
    this.#errorsOnly = options.errorsOnly === true;
    // @req FR:logging/providers.console.errors-only.redacted
    this.unredacted = !this.#errorsOnly;
    if (this.#errorsOnly)
      this.accepts = (record) => SEVERE.includes(record.actionModifier);
  }

  emit(record: LogRecord): void {
    switch (record.actionModifier) {
      case "warning":
        console.warn(record);
        break;
      case "error":
        console.error(record);
        break;
      // @req FR:logging/providers.console.fail
      case "fail":
        console.error(record);
        break;
      // @req FR:logging/providers.console.errors-only
      default:
        if (this.#errorsOnly) return;
        if (record.actionModifier === "debug") console.debug(record);
        else console.log(record);
    }
  }
}
