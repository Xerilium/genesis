import { vi } from "vitest";
import type {
  ErrorCatalog,
  ErrorLocalizer,
  ErrorLogger,
} from "../src/types.js";

export function makeCatalog(
  messages: Record<string, string>,
  mitigations: Record<string, string> = {},
): ErrorCatalog {
  return { message: (c) => messages[c], mitigation: (c) => mitigations[c] };
}

export function makeLocalizer(
  entries: Record<string, unknown>,
  language = "xx",
): ErrorLocalizer {
  return { language, has: (k) => k in entries, get: (k) => entries[k] };
}

export function makeLogger() {
  return { warn: vi.fn(), error: vi.fn() } satisfies ErrorLogger;
}
