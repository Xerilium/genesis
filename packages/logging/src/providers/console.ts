import type { LogProvider } from "../types.js";

// @req FR:logging/console.@function
// @req FR:logging/console.write
// @req FR:logging/console.only
export function consoleProvider(): LogProvider {
  return {
    // @req FR:logging/console.unredacted
    // @req FR:logging/logger.redact.bypass
    unredacted: true,
    emit(record) {
      switch (record.actionModifier) {
        case "debug":
          console.debug(record);
          break;
        case "warning":
          console.warn(record);
          break;
        case "error":
          console.error(record);
          break;
        default:
          console.log(record);
      }
    },
  };
}
