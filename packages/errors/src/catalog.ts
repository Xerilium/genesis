import type { ErrorCatalog } from "./types.js";

const messages: Record<string, string> = {
  ErrorUnhandled: "Something went wrong.",
};

const mitigations: Record<string, string> = {
  ErrorUnhandled:
    "1. Reload the page and try again.\n2. If the error stays, open **Details** and copy the text for support.",
};

/** @req FR:error-handling/error.catalog.default */
export const builtInCatalog: ErrorCatalog = {
  message: (code) => messages[code],
  mitigation: (code) => mitigations[code],
};
