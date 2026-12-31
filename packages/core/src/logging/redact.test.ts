import { describe, expect, it } from "vitest";
import { Redact } from "./redact.js";
import type { LogRecord } from "./types.js";

const redact = (record: LogRecord): LogRecord => Redact.record(record);

const baseRecord: LogRecord = {
  source: "TestSource",
  action: "TestAction",
  actionModifier: "mark",
  sessionId: "11111111-1111-1111-1111-111111111111",
  userId: "22222222-2222-2222-2222-222222222222",
  timestamp: "2000-06-03T00:00:00.000Z",
  duration: 42,
};

describe("Redact.record", () => {
  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   * @req FR:logging/redact.copy
   */
  it("returns a new record without mutating the input", () => {
    const input: LogRecord = {
      ...baseRecord,
      data: { url: "ops@example.com" },
    };
    const out = redact(input);
    expect(out).not.toBe(input);
    expect(input.data).toEqual({ url: "ops@example.com" });
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("preserves identity and timing fields verbatim", () => {
    const out = redact({ ...baseRecord, data: { x: 1 } });
    expect(out.source).toBe(baseRecord.source);
    expect(out.action).toBe(baseRecord.action);
    expect(out.actionModifier).toBe(baseRecord.actionModifier);
    expect(out.timestamp).toBe(baseRecord.timestamp);
    expect(out.duration).toBe(baseRecord.duration);
    expect(out.sessionId).toBe(baseRecord.sessionId);
    expect(out.userId).toBe(baseRecord.userId);
  });

  /** @req FR:logging/redact.preserve */
  it("preserves data.error.correlationId verbatim (the only field name guaranteed to be a GUID we want kept)", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "ExampleFailed",
          source: "Remote",
          correlationId: "33333333-3333-3333-3333-333333333333",
          message: "failed for account 44444444-4444-4444-4444-444444444444",
        },
      },
    });
    const err = out.data!.error as Record<string, unknown>;
    expect(err.code).toBe("ExampleFailed");
    expect(err.source).toBe("Remote");
    expect(err.correlationId).toBe("33333333-3333-3333-3333-333333333333");
    // The unrelated GUID inside the message MUST still be redacted.
    expect(err.message).toBe("failed for account {guid}");
  });

  /** @req FR:logging/redact.preserve */
  it("preserves correlationId inside data.error.innerError too", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "Outer",
          source: "Remote",
          message: "outer",
          innerError: {
            code: "Inner",
            source: "Store",
            correlationId: "55555555-5555-5555-5555-555555555555",
            message: "inner",
          },
        },
      },
    });
    const inner = (out.data!.error as Record<string, unknown>)
      .innerError as Record<string, unknown>;
    expect(inner.code).toBe("Inner");
    expect(inner.source).toBe("Store");
    expect(inner.correlationId).toBe("55555555-5555-5555-5555-555555555555");
  });

  /** @req FR:logging/redact.preserve */
  it("preserves a top-level data.correlationId (GUID) verbatim, anywhere in data", () => {
    const out = redact({
      ...baseRecord,
      data: { correlationId: "66666666-6666-6666-6666-666666666666" },
    });
    expect(out.data!.correlationId).toBe(
      "66666666-6666-6666-6666-666666666666",
    );
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("redacts a top-level data.source carrying an email", () => {
    const out = redact({
      ...baseRecord,
      data: { source: "ops@example.com" },
    });
    expect(out.data!.source).toBe("{email}");
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("redacts a top-level data.code carrying an embedded GUID", () => {
    const out = redact({
      ...baseRecord,
      data: { code: "account aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee revoked" },
    });
    expect(out.data!.code).toBe("account {guid} revoked");
  });

  describe("FR:logging/redact.rules", () => {
    /** @req FR:logging/redact.rules */
    it("replaces a JWT-shaped Bearer value as a single {bearer}, not Bearer + {jwt}", () => {
      // If JWT ran before Bearer, the JWT half would become {jwt}, leaving
      // a dangling "Bearer {jwt}" string. The correct collapse is the whole
      // Bearer-prefixed value to one {bearer}.
      const jwt = "eyJhbGci.eyJzdWI.SflKxw";
      const out = redact({ ...baseRecord, data: { auth: `Bearer ${jwt}` } });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/redact.rules */
    it("replaces an email address that embeds a GUID as a single {email}, not an address with {guid} inside", () => {
      // If GUID ran before email, the embedded GUID would become {guid}
      // and break the address match, leaving a half-redacted address exposed.
      const out = redact({
        ...baseRecord,
        data: { contact: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee@example.com" },
      });
      expect(out.data!.contact).toBe("{email}");
    });
  });

  /** @req FR:logging/redact.preserve */
  it("preserves every correlationId encountered in data, regardless of nesting", () => {
    const out = redact({
      ...baseRecord,
      data: {
        correlationId: "11111111-2222-3333-4444-555555555555",
        error: {
          code: "Outer",
          source: "Remote",
          correlationId: "77777777-7777-7777-7777-777777777777",
          innerError: {
            correlationId: "88888888-8888-8888-8888-888888888888",
          },
        },
      },
    });
    expect(out.data!.correlationId).toBe(
      "11111111-2222-3333-4444-555555555555",
    );
    const err = out.data!.error as Record<string, unknown>;
    expect(err.correlationId).toBe("77777777-7777-7777-7777-777777777777");
    const inner = err.innerError as Record<string, unknown>;
    expect(inner.correlationId).toBe("88888888-8888-8888-8888-888888888888");
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("redacts source/code in an unrelated nested object", () => {
    const out = redact({
      ...baseRecord,
      data: {
        request: {
          source: "ops@example.com",
          code: "account aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        },
      },
    });
    const req = out.data!.request as Record<string, unknown>;
    expect(req.source).toBe("{email}");
    expect(req.code).toBe("account {guid}");
  });

  describe("FR:logging/redact.linear", () => {
    // The boundary guard on the email rule keeps a failed attempt from rescanning
    // the same run one character later. Threshold is deliberately loose; it is
    // there to catch the quadratic shape coming back, not to time the engine.
    /** @req FR:logging/redact.linear */
    it("scans a long unbroken string without rescanning it per character", () => {
      const unbroken = "a1".repeat(16384);
      const started = performance.now();
      const out = redact({ ...baseRecord, data: { note: unbroken } });
      expect(performance.now() - started).toBeLessThan(200);
      expect(out.data!.note).toBe(unbroken);
    });

    /** @req FR:logging/redact.linear */
    it("scans a long run of dotted labels without rescanning it per label", () => {
      const dotted = "ab.".repeat(8192);
      const started = performance.now();
      const out = redact({ ...baseRecord, data: { note: dotted } });
      expect(performance.now() - started).toBeLessThan(200);
      expect(out.data!.note).toBe(dotted);
    });

    /** @req FR:logging/redact.rules */
    it("does NOT replace ordinary URLs", () => {
      const out = redact({
        ...baseRecord,
        data: { url: "https://example.com/docs/page" },
      });
      expect(out.data!.url).toBe("https://example.com/docs/page");
    });
  });

  describe("FR:logging/redact.rules.guid", () => {
    /** @req FR:logging/redact.rules.guid */
    it("replaces a standalone lowercase GUID with {guid}", () => {
      const out = redact({
        ...baseRecord,
        data: { accountId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" },
      });
      expect(out.data!.accountId).toBe("{guid}");
    });

    /** @req FR:logging/redact.rules.guid */
    it("replaces a standalone uppercase GUID with {guid}", () => {
      const out = redact({
        ...baseRecord,
        data: { accountId: "AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE" },
      });
      expect(out.data!.accountId).toBe("{guid}");
    });

    /** @req FR:logging/redact.rules.guid */
    it("replaces a GUID embedded in a sentence", () => {
      const out = redact({
        ...baseRecord,
        data: {
          msg: "object id aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee was denied",
        },
      });
      expect(out.data!.msg).toBe("object id {guid} was denied");
    });

    /** @req FR:logging/redact.rules.guid */
    it("replaces multiple GUIDs in one string", () => {
      const out = redact({
        ...baseRecord,
        data: {
          msg: "account aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee object 11111111-2222-3333-4444-555555555555",
        },
      });
      expect(out.data!.msg).toBe("account {guid} object {guid}");
    });
  });

  describe("FR:logging/redact.rules.email", () => {
    /** @req FR:logging/redact.rules.email */
    it("replaces a standalone email with {email}", () => {
      const out = redact({
        ...baseRecord,
        data: { user: "alice@example.com" },
      });
      expect(out.data!.user).toBe("{email}");
    });

    /** @req FR:logging/redact.rules.email */
    it("replaces a UPN with {email}", () => {
      const out = redact({
        ...baseRecord,
        data: { user: "alice.smith@example.org" },
      });
      expect(out.data!.user).toBe("{email}");
    });

    // Regression: the boundary guard is a consuming `^`-or-one-character
    // alternation, not `(?<!...)`, so it must still fire (and not eat
    // neighboring text) at the very start of the string and immediately after
    // punctuation.
    /** @req FR:logging/redact.rules.email */
    it("scrubs an email at the very start of the string", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "alice@example.com sent the report" },
      });
      expect(out.data!.note).toBe("{email} sent the report");
    });

    /** @req FR:logging/redact.rules.email */
    it("preserves the punctuation immediately before a scrubbed email", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "(alice@example.com)" },
      });
      expect(out.data!.note).toBe("({email})");
    });

    /** @req FR:logging/redact.rules.email */
    it("replaces an email embedded in a sentence", () => {
      const out = redact({
        ...baseRecord,
        data: { msg: "user alice@example.com lacks permission" },
      });
      expect(out.data!.msg).toBe("user {email} lacks permission");
    });

    // Regression: a global regex resumes scanning at the END of the previous
    // match. When the character there is itself a valid local-part character
    // (`.`, `-`, `_`, `+`, `%`), no boundary exists at that position, so a
    // naive single-pass replace skips the second address entirely instead of
    // scrubbing it.
    /** @req FR:logging/redact.rules.email */
    it("scrubs a second email that abuts the first with no space between them", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "notified a@x.com-b@y.com" },
      });
      expect(out.data!.note).toBe("notified {email}{email}");
    });

    // Regression: a "repeat the whole-string pass until it stops changing"
    // loop closes the two-address case above but not three or more.
    /** @req FR:logging/redact.rules.email */
    it("scrubs every address in a run of three or more abutting emails", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "notified a@x.com-b@y.com-c@z.com" },
      });
      expect(out.data!.note).toBe("notified {email}{email}{email}");
      expect(out.data!.note).not.toContain("b@");
    });
  });

  describe("FR:logging/redact.rules.bearer", () => {
    /** @req FR:logging/redact.rules.bearer */
    it("replaces a standard Bearer value", () => {
      const out = redact({
        ...baseRecord,
        data: { auth: "Bearer abc.def-ghi_jkl+mno=" },
      });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/redact.rules.bearer */
    it("replaces Bearer (case-insensitive)", () => {
      const out = redact({ ...baseRecord, data: { auth: "bearer abcdefghi" } });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/redact.rules.bearer */
    it("replaces a Bearer value embedded in a header dump", () => {
      const out = redact({
        ...baseRecord,
        data: {
          msg: "request failed: Authorization=Bearer abc.def.ghi for resource X",
        },
      });
      expect(out.data!.msg).toBe(
        "request failed: Authorization={bearer} for resource X",
      );
    });
  });

  describe("FR:logging/redact.rules.jwt", () => {
    /** @req FR:logging/redact.rules.jwt */
    it("replaces a bare JWT with {jwt}", () => {
      const jwt =
        "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjMifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
      const out = redact({ ...baseRecord, data: { credential: jwt } });
      expect(out.data!.credential).toBe("{jwt}");
    });

    /** @req FR:logging/redact.rules.jwt */
    it("replaces a JWT embedded in a sentence", () => {
      const jwt = "eyJhbGci.eyJzdWI.SflKxw";
      const out = redact({
        ...baseRecord,
        data: { msg: `received value=${jwt} during refresh` },
      });
      expect(out.data!.msg).toBe("received value={jwt} during refresh");
    });
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("recursively redacts nested objects", () => {
    const out = redact({
      ...baseRecord,
      data: {
        nested: { deep: { uri: "ops@example.com" } },
      },
    });
    const deep = (out.data!.nested as Record<string, unknown>).deep as Record<
      string,
      unknown
    >;
    expect(deep.uri).toBe("{email}");
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("recursively redacts items inside arrays", () => {
    const out = redact({
      ...baseRecord,
      data: { items: ["ops@example.com", "safe", "alice@example.com"] },
    });
    expect(out.data!.items).toEqual(["{email}", "safe", "{email}"]);
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("redacts data.error.message and data.error.stack", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "X",
          source: "Y",
          message: "failed to notify ops@example.com",
          stack: "at fn ops@example.com:1:1",
        },
      },
    });
    const err = out.data!.error as Record<string, unknown>;
    expect(err.message).toBe("failed to notify {email}");
    expect(err.stack).toBe("at fn {email}:1:1");
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("recursively redacts data.error.innerError.message", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "Outer",
          source: "S",
          message: "outer",
          innerError: {
            code: "Inner",
            source: "S",
            message: "account aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee blocked",
          },
        },
      },
    });
    const inner = (out.data!.error as Record<string, unknown>)
      .innerError as Record<string, unknown>;
    expect(inner.message).toBe("account {guid} blocked");
    expect(inner.code).toBe("Inner");
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("handles a record with no data", () => {
    const out = redact({ ...baseRecord });
    expect(out.data).toBeUndefined();
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/redact.@api
   */
  it("preserves numbers, booleans, and null values verbatim", () => {
    const out = redact({
      ...baseRecord,
      data: { count: 7, flag: true, nada: null },
    });
    expect(out.data).toEqual({ count: 7, flag: true, nada: null });
  });

  /** @req FR:logging/redact.circular */
  it("replaces a value that refers back to itself with {circular}", () => {
    const data: Record<string, unknown> = { note: "plain" };
    data.self = data;
    const out = redact({ ...baseRecord, data });
    expect(out.data).toEqual({ note: "plain", self: "{circular}" });
  });
});

describe("Redact.containsRedactable", () => {
  /** @req FR:logging/redact.contains */
  it.each([
    ["email", "reach me at ops@example.com"],
    ["bearer value", "Authorization: Bearer abc.def-123"],
    ["jwt", "value eyJhbGc.eyJzdWI.sig123"],
    ["guid", "3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
  ])(
    "returns true for a %s (matches what Redact.record scrubs)",
    (_label, value) => {
      expect(Redact.containsRedactable(value)).toBe(true);
    },
  );

  /** @req FR:logging/redact.contains */
  it("walks arrays and nested objects", () => {
    expect(Redact.containsRedactable({ a: [{ b: ["ops@example.com"] }] })).toBe(
      true,
    );
    expect(Redact.containsRedactable(["plain", { n: 1 }])).toBe(false);
  });

  /** @req FR:logging/redact.contains */
  it("terminates on data that refers back to itself, still finding what is redactable", () => {
    const loop: Record<string, unknown> = { note: "plain" };
    loop.self = loop;
    expect(Redact.containsRedactable(loop)).toBe(false);
    loop.owner = "ops@example.com";
    expect(Redact.containsRedactable(loop)).toBe(true);
  });

  /** @req FR:logging/redact.contains */
  it("returns false for non-redactable strings and non-string primitives", () => {
    expect(Redact.containsRedactable("just a plain note")).toBe(false);
    expect(Redact.containsRedactable(42)).toBe(false);
    expect(Redact.containsRedactable(null)).toBe(false);
    expect(Redact.containsRedactable(true)).toBe(false);
  });
});
