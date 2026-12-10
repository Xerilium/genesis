import { describe, expect, it } from "vitest";
import { redact } from "./redact.js";
import type { LogRecord } from "./types.js";

const record = (text: string): LogRecord => ({
  source: "Speed",
  action: "Check",
  actionModifier: "debug",
  sessionId: "s",
  userId: "u",
  timestamp: "2026-01-01T00:00:00.000Z",
  duration: 0,
  data: { text },
});

describe("redact speed", () => {
  // @req FR:logging/logger.redact.linear
  it("redacts a 32 KB string with no match in under 100 ms", () => {
    const input = record("a".repeat(32 * 1024));
    const start = performance.now();
    redact(input);
    expect(performance.now() - start).toBeLessThan(100);
  });

  // @req FR:logging/logger.redact.linear
  it("redacts a long run of email-like characters in under 100 ms", () => {
    const input = record("a.b-c_d+e%f".repeat(3000));
    const start = performance.now();
    redact(input);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
