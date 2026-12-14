import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context/context.js";
import type { DangerousSettings } from "./dangerously.js";
import { Dangerously } from "./dangerously.js";
import * as dangerouslyModule from "./dangerously.js";
import { LoggingTest } from "./test/logging-test.js";
import { LoggingSlots } from "./slots.js";
import type { LogRecord } from "./types.js";

interface Harness {
  context: Context;
  sent: LogRecord[];
  settings: {
    level: string | undefined;
    console: boolean;
    development: boolean;
  };
  dangerous: Dangerously;
}

/** Builds a Dangerously whose settings the test can change. */
function harness(withTransport = true): Harness {
  const context = LoggingTest.context();
  const sent: LogRecord[] = [];
  const settings = {
    level: undefined as string | undefined,
    console: false,
    development: true,
  };
  const readers: DangerousSettings = {
    level: () => settings.level,
    consoleEnabled: () => settings.console,
    development: () => settings.development,
    ...(withTransport && {
      transport: { send: (record) => sent.push(record) },
    }),
  };
  return {
    context,
    sent,
    settings,
    dangerous: new Dangerously(context, readers),
  };
}

describe("Dangerously", () => {
  let h: Harness;

  beforeEach(() => {
    h = harness();
  });

  /**
   * @req FR:logging/dangerously.@api
   * @req FR:logging/dangerously.input
   * @req FR:logging/dangerously.record
   * @req FR:logging/dangerously.transport
   */
  it("sends the record to the transport it was given", () => {
    h.dangerous.log("Signup", "Submit", { note: "x" });
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0]).toMatchObject({
      source: "Signup",
      action: "Submit",
      actionModifier: "mark",
      duration: 0,
    });
    expect(h.sent[0]!.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });

  /**
   * @req FR:logging/dangerously.redaction
   * @req FR:logging/dangerously.identifiers
   * @req FR:logging/dangerously.identifiers.empty
   */
  it("bypassRedaction forwards data verbatim; identifiers are empty unless opted in", () => {
    h.dangerous.log(
      "Signup",
      "Submit",
      { email: "visitor@example.com" },
      { bypassRedaction: true },
    );

    expect(h.sent[0]!.data).toEqual({ email: "visitor@example.com" });
    expect(h.sent[0]!.sessionId).toBe("");
    expect(h.sent[0]!.userId).toBe("");
  });

  /** @req FR:logging/dangerously.redaction */
  it("redacts data by default (no bypassRedaction): email becomes {email}", () => {
    h.dangerous.log("Ops", "Note", { note: "reach me at ops@example.com" });

    expect(h.sent[0]!.data).toEqual({ note: "reach me at {email}" });
  });

  /** @req FR:logging/dangerously.identifiers */
  it("attaches userId/sessionId only when opted in", () => {
    h.dangerous.log(
      "Feature",
      "Mark",
      { k: "v" },
      { userId: true, sessionId: true },
    );

    const { sessionId, userId } = h.context.get(LoggingSlots.session).get();
    expect(h.sent[0]!.userId).toBe(userId);
    expect(h.sent[0]!.sessionId).toBe(sessionId);
    expect(userId).not.toBe("");
  });

  /** @req FR:logging/dangerously.identifiers */
  it("attaches only the identifier that was opted in", () => {
    h.dangerous.log("Feature", "Mark", { k: "v" }, { userId: true });
    h.dangerous.log("Feature", "Mark", { k: "v" }, { sessionId: true });

    expect(h.sent[0]!.userId).not.toBe("");
    expect(h.sent[0]!.sessionId).toBe("");
    expect(h.sent[1]!.userId).toBe("");
    expect(h.sent[1]!.sessionId).not.toBe("");
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("throws in development when co-emitting redactable data with an identifier while bypassing redaction", () => {
    expect(() =>
      h.dangerous.log(
        "Bad",
        "Leak",
        { email: "visitor@example.com" },
        { userId: true, bypassRedaction: true },
      ),
    ).toThrow(
      /co-emit redactable personal data with a durable telemetry identifier/,
    );
    expect(h.sent).toHaveLength(0);
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("detects an email nested inside arrays and objects (guard walks the whole payload)", () => {
    expect(() =>
      h.dangerous.log(
        "Bad",
        "Leak",
        { recipients: [{ to: ["ops@example.com"] }], count: 1 },
        { sessionId: true, bypassRedaction: true },
      ),
    ).toThrow(/co-emit redactable personal data/);
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("guards the full redactable surface, not just email (for example a GUID)", () => {
    expect(() =>
      h.dangerous.log(
        "Bad",
        "Leak",
        { oid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301" },
        { userId: true, bypassRedaction: true },
      ),
    ).toThrow(/co-emit redactable personal data/);
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("does not throw outside development", () => {
    h.settings.development = false;

    expect(() =>
      h.dangerous.log(
        "Bad",
        "Leak",
        { email: "visitor@example.com" },
        { userId: true, bypassRedaction: true },
      ),
    ).not.toThrow();
    expect(h.sent).toHaveLength(1);
  });

  /**
   * Opt-out invariant: with the level at None the user has opted out, so the
   * identifier opt-ins MUST be ignored. The guard does not fire either, because
   * no identifier is attached.
   *
   * @req FR:logging/dangerously.identifiers
   */
  it("does not attach userId/sessionId when telemetry is opted out", () => {
    h.settings.level = "None";

    h.dangerous.log(
      "Feature",
      "Mark",
      { email: "visitor@example.com" },
      { userId: true, sessionId: true, bypassRedaction: true },
    );

    expect(h.sent[0]!.userId).toBe("");
    expect(h.sent[0]!.sessionId).toBe("");
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("does NOT throw when the bypassed payload has identifiers but nothing redactable", () => {
    expect(() =>
      h.dangerous.log(
        "Ok",
        "Mark",
        { count: 3, flag: true, nothing: null, tags: ["alpha", "beta"] },
        { userId: true, bypassRedaction: true },
      ),
    ).not.toThrow();
    expect(h.sent).toHaveLength(1);
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("does NOT throw for redactable data + identifier when redaction is NOT bypassed", () => {
    expect(() =>
      h.dangerous.log(
        "Ok",
        "Mark",
        { email: "visitor@example.com" },
        { userId: true },
      ),
    ).not.toThrow();
    expect(h.sent[0]!.data).toEqual({ email: "{email}" });
  });

  /** @req FR:logging/dangerously.pii-guard */
  it("does NOT throw for bypass + redactable data when no identifier is attached", () => {
    expect(() =>
      h.dangerous.log(
        "Ok",
        "Mark",
        { email: "visitor@example.com" },
        { bypassRedaction: true },
      ),
    ).not.toThrow();
    expect(h.sent).toHaveLength(1);
  });

  /** @req FR:logging/dangerously.no-transport */
  it("does nothing when no transport is given and the console echo is off", () => {
    const quiet = harness(false);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    quiet.dangerous.log("Signup", "Submit", { note: "x" });

    expect(logSpy).not.toHaveBeenCalled();
    expect(quiet.sent).toEqual([]);
  });

  /** @req FR:logging/dangerously.console */
  it("echoes to the console when the echo is on, even with no transport", () => {
    const quiet = harness(false);
    quiet.settings.console = true;
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    quiet.dangerous.log(
      "Signup",
      "Submit",
      { email: "visitor@example.com" },
      { bypassRedaction: true },
    );

    expect(logSpy).toHaveBeenCalledOnce();
    expect(logSpy.mock.calls[0]![0]).toMatchObject({
      source: "Signup",
      action: "Submit",
      data: { email: "visitor@example.com" },
    });
  });

  /** @req FR:logging/dangerously.console */
  it("echoes the SAME (redacted by default) record that the transport receives", () => {
    h.settings.console = true;
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    h.dangerous.log("Signup", "Submit", { email: "visitor@example.com" });

    expect(logSpy).toHaveBeenCalledOnce();
    expect(logSpy.mock.calls[0]![0]).toMatchObject({
      data: { email: "{email}" },
    });
    expect(h.sent[0]!.data).toEqual({ email: "{email}" });
  });

  /** @req FR:logging/dangerously.console */
  it("does not echo to the console when the echo is off", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    h.dangerous.log("Signup", "Submit", { note: "x" });

    expect(logSpy).not.toHaveBeenCalled();
    expect(h.sent).toHaveLength(1);
  });

  /** @req FR:logging/dangerously.no-provider */
  it("is a class with a log method, not a LogProvider: no emit or unredacted shape", () => {
    expect(typeof h.dangerous.log).toBe("function");
    expect("emit" in h.dangerous).toBe(false);
    expect("unredacted" in h.dangerous).toBe(false);
    expect(h.dangerous.log("S", "A", {})).toBeUndefined();
  });

  /** @req FR:logging/dangerously.transport */
  it("exposes one runtime name, so a rename cannot bypass review", () => {
    expect(Object.keys(dangerouslyModule)).toEqual(["Dangerously"]);
  });

  /**
   * @req FR:logging/dangerously.settings
   * @req FR:logging/level.opt-out
   */
  it("reads the level fresh on every call", () => {
    h.dangerous.log("S", "A", {}, { userId: true });
    h.settings.level = "none";
    h.dangerous.log("S", "A", {}, { userId: true });

    expect(h.sent[0]!.userId).not.toBe("");
    expect(h.sent[1]!.userId).toBe("");
  });
});
