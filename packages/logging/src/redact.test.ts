import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  _resetRedactionRulesForTests,
  redact,
  registerRedactionRule,
} from "./redact.js";
import type { LogRecord } from "./types.js";

// A consumer-style rule for an internal host suffix, used to test registration.
const HOST_RULE = {
  name: "example-host",
  pattern:
    /(^|[^A-Za-z0-9@-])((?:https?:\/\/)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+){0,16}\.db\.example\.internal(?:\/[^\s"'<>]*)?)/gi,
  replacement: "$1{host}",
};

beforeEach(() => {
  registerRedactionRule(HOST_RULE);
});

afterEach(() => {
  _resetRedactionRulesForTests();
});

const baseRecord: LogRecord = {
  source: "TestSource",
  action: "TestAction",
  actionModifier: "mark",
  sessionId: "11111111-1111-1111-1111-111111111111",
  userId: "22222222-2222-2222-2222-222222222222",
  timestamp: "2026-06-03T00:00:00.000Z",
  duration: 42,
};

describe("redact", () => {
  /** @req FR:logging/logger.redact */
  it("returns a new record without mutating the input", () => {
    const input: LogRecord = {
      ...baseRecord,
      data: { url: "https://abc.db.example.internal" },
    };
    const out = redact(input);
    expect(out).not.toBe(input);
    expect(input.data).toEqual({ url: "https://abc.db.example.internal" });
  });

  /** @req FR:logging/logger.redact */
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

  /** @req FR:logging/logger.redact.preserve */
  it("preserves data.error.correlationId verbatim (the only field name guaranteed to be a GUID we want kept)", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "SampleActionRequired",
          source: "Auth",
          correlationId: "33333333-3333-3333-3333-333333333333",
          message:
            "sign-in failed for tenant 44444444-4444-4444-4444-444444444444",
        },
      },
    });
    const err = out.data!.error as Record<string, unknown>;
    expect(err.code).toBe("SampleActionRequired");
    expect(err.source).toBe("Auth");
    expect(err.correlationId).toBe("33333333-3333-3333-3333-333333333333");
    // The unrelated GUID inside the message MUST still be redacted.
    expect(err.message).toBe("sign-in failed for tenant {guid}");
  });

  /** @req FR:logging/logger.redact.preserve */
  it("preserves correlationId inside data.error.innerError too", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "Outer",
          source: "Auth",
          message: "outer",
          innerError: {
            code: "Inner",
            source: "ARM",
            correlationId: "55555555-5555-5555-5555-555555555555",
            message: "inner",
          },
        },
      },
    });
    const inner = (out.data!.error as Record<string, unknown>)
      .innerError as Record<string, unknown>;
    expect(inner.code).toBe("Inner");
    expect(inner.source).toBe("ARM");
    expect(inner.correlationId).toBe("55555555-5555-5555-5555-555555555555");
  });

  /** @req FR:logging/logger.redact.preserve */
  it("preserves a top-level data.correlationId (GUID) verbatim, anywhere in data", () => {
    const out = redact({
      ...baseRecord,
      data: { correlationId: "66666666-6666-6666-6666-666666666666" },
    });
    expect(out.data!.correlationId).toBe(
      "66666666-6666-6666-6666-666666666666",
    );
  });

  /** @req FR:logging/logger.redact */
  it("redacts a top-level data.source carrying an email", () => {
    const out = redact({
      ...baseRecord,
      data: { source: "ops@example.com" },
    });
    expect(out.data!.source).toBe("{email}");
  });

  /** @req FR:logging/logger.redact */
  it("redacts a top-level data.code carrying an embedded GUID", () => {
    const out = redact({
      ...baseRecord,
      data: { code: "tenant aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee revoked" },
    });
    expect(out.data!.code).toBe("tenant {guid} revoked");
  });

  describe("FR:logging/logger.redact.rules", () => {
    /** @req FR:logging/logger.redact.rules */
    it("replaces a JWT-shaped Bearer value as a single {bearer}, not Bearer + {jwt}", () => {
      // If JWT ran before Bearer, the token half would become {jwt}, leaving
      // a dangling "Bearer {jwt}" string. The correct collapse is the whole
      // Bearer-prefixed value to one {bearer}.
      const jwt = "eyJhbGci.eyJzdWI.SflKxw";
      const out = redact({ ...baseRecord, data: { auth: `Bearer ${jwt}` } });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/logger.redact.rules */
    /** @req FR:logging/logger.redact.rules.registered */
    it("replaces a registered identifier embedding a GUID as one token, not with {guid} inside", () => {
      // If GUID ran before registered rules, the embedded GUID would become
      // {guid} and break the host match, leaving a half-redacted URL exposed.
      const out = redact({
        ...baseRecord,
        data: {
          endpoint:
            "https://aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.db.example.internal/x",
        },
      });
      expect(out.data!.endpoint).toBe("{host}");
    });
  });

  /** @req FR:logging/logger.redact.preserve */
  it("preserves every correlationId encountered in data, regardless of nesting", () => {
    const out = redact({
      ...baseRecord,
      data: {
        correlationId: "11111111-2222-3333-4444-555555555555",
        error: {
          code: "Outer",
          source: "Auth",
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

  /** @req FR:logging/logger.redact */
  it("redacts source/code in an unrelated nested object", () => {
    const out = redact({
      ...baseRecord,
      data: {
        request: {
          source: "https://abc.db.example.internal",
          code: "tenant aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        },
      },
    });
    const req = out.data!.request as Record<string, unknown>;
    expect(req.source).toBe("{host}");
    expect(req.code).toBe("tenant {guid}");
  });

  describe("FR:logging/logger.redact.register", () => {
    /** @req FR:logging/logger.redact.register */
    /** @req FR:logging/logger.redact.rules.registered */
    it("applies a registered rule to every string in data", () => {
      const out = redact({
        ...baseRecord,
        data: {
          endpoint:
            "failed at https://contoso.db.example.internal/v1 while retrying",
        },
      });
      expect(out.data!.endpoint).toBe("failed at {host} while retrying");
    });

    /** @req FR:logging/logger.redact.rules.registered */
    it("applies registered rules in registration order", () => {
      _resetRedactionRulesForTests();
      registerRedactionRule({
        name: "a",
        pattern: /alpha/g,
        replacement: "beta",
      });
      registerRedactionRule({
        name: "b",
        pattern: /beta/g,
        replacement: "{b}",
      });
      const out = redact({ ...baseRecord, data: { v: "alpha" } });
      expect(out.data!.v).toBe("{b}");
    });

    /** @req FR:logging/logger.redact.register */
    it("leaves values unchanged when no rule is registered", () => {
      _resetRedactionRulesForTests();
      const out = redact({
        ...baseRecord,
        data: { v: "https://contoso.db.example.internal" },
      });
      expect(out.data!.v).toBe("https://contoso.db.example.internal");
    });

    /** @req FR:logging/logger.redact.register.global */
    it("rejects a pattern without the global flag", () => {
      expect(() =>
        registerRedactionRule({ name: "x", pattern: /x/, replacement: "{x}" }),
      ).toThrow(TypeError);
    });

    /** @req FR:logging/logger.redact.register.unique */
    it("rejects a duplicate rule name", () => {
      expect(() => registerRedactionRule(HOST_RULE)).toThrow(TypeError);
    });
  });

  describe("FR:logging/logger.redact.rules.guid", () => {
    /**
     * @req FR:logging/logger.redact.rules.guid
     * @req FR:logging/logger.redact.preserve.only
     */
    it("replaces a standalone lowercase GUID with {guid}", () => {
      const out = redact({
        ...baseRecord,
        data: { tenantId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" },
      });
      expect(out.data!.tenantId).toBe("{guid}");
    });

    /** @req FR:logging/logger.redact.rules.guid */
    it("replaces a standalone uppercase GUID with {guid}", () => {
      const out = redact({
        ...baseRecord,
        data: { tenantId: "AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE" },
      });
      expect(out.data!.tenantId).toBe("{guid}");
    });

    /** @req FR:logging/logger.redact.rules.guid */
    it("replaces a GUID embedded in a sentence", () => {
      const out = redact({
        ...baseRecord,
        data: {
          msg: "object id aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee was denied",
        },
      });
      expect(out.data!.msg).toBe("object id {guid} was denied");
    });

    /** @req FR:logging/logger.redact.rules.guid */
    it("replaces multiple GUIDs in one string", () => {
      const out = redact({
        ...baseRecord,
        data: {
          msg: "tenant aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee object 11111111-2222-3333-4444-555555555555",
        },
      });
      expect(out.data!.msg).toBe("tenant {guid} object {guid}");
    });
  });

  describe("FR:logging/logger.redact.rules.email", () => {
    /** @req FR:logging/logger.redact.rules.email */
    it("replaces a standalone email with {email}", () => {
      const out = redact({
        ...baseRecord,
        data: { user: "alice@contoso.com" },
      });
      expect(out.data!.user).toBe("{email}");
    });

    /** @req FR:logging/logger.redact.rules.email */
    it("replaces a UPN with {email}", () => {
      const out = redact({
        ...baseRecord,
        data: { user: "alice.smith@contoso.onmicrosoft.com" },
      });
      expect(out.data!.user).toBe("{email}");
    });

    // Regression: the
    // boundary guard is a consuming `^`-or-one-character alternation, not
    // `(?<!...)`, so it must still fire (and not eat neighboring text) at the
    // very start of the string and immediately after punctuation.
    /** @req FR:logging/logger.redact.rules.email */
    it("scrubs an email at the very start of the string", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "alice@contoso.com sent the report" },
      });
      expect(out.data!.note).toBe("{email} sent the report");
    });

    /** @req FR:logging/logger.redact.rules.email */
    it("preserves the punctuation immediately before a scrubbed email", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "(alice@contoso.com)" },
      });
      expect(out.data!.note).toBe("({email})");
    });

    /** @req FR:logging/logger.redact.rules.email */
    it("replaces an email embedded in a sentence", () => {
      const out = redact({
        ...baseRecord,
        data: { msg: "user alice@contoso.com lacks permission" },
      });
      expect(out.data!.msg).toBe("user {email} lacks permission");
    });

    // Regression: a global regex resumes scanning at the END of the previous
    // match. When the character there is itself a valid local-part character
    // (`.`, `-`, `_`, `+`, `%`), no boundary exists at that position, so a
    // naive single-pass replace skips the second address entirely instead of
    // scrubbing it.
    /** @req FR:logging/logger.redact.rules.email */
    it("scrubs a second email that abuts the first with no space between them", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "notified a@x.com-b@y.com" },
      });
      expect(out.data!.note).toBe("notified {email}{email}");
    });

    // Regression: a "repeat the whole-string pass until it stops changing"
    // loop closes the two-address case above (the second attempt starts fresh
    // against the `}` of the just-inserted `{email}` token) but not three or
    // more — the malformed match a resumed scan produces for the THIRD address
    // onward is already stable on the first pass, so the loop exits having
    // scrubbed only the first and swallowed the second's local part into the
    // third's match, leaving a name in the record.
    /** @req FR:logging/logger.redact.rules.email */
    it("scrubs every address in a run of three or more abutting emails", () => {
      const out = redact({
        ...baseRecord,
        data: { note: "notified a@x.com-b@y.com-c@z.com" },
      });
      expect(out.data!.note).toBe("notified {email}{email}{email}");
      expect(out.data!.note).not.toContain("b@");
    });

    // Regression: email runs before registered rules, so an address whose
    // domain matches one collapses whole and never leaves the local part (a
    // person's name) exposed.
    /** @req FR:logging/logger.redact.rules.email */
    it("scrubs a whole email whose domain matches a registered rule, not just the domain", () => {
      const out = redact({
        ...baseRecord,
        data: { user: "alice.smith@contoso.db.example.internal" },
      });
      expect(out.data!.user).toBe("{email}");
    });
  });

  describe("FR:logging/logger.redact.rules.bearer", () => {
    /** @req FR:logging/logger.redact.rules.bearer */
    it("replaces a standard Bearer value", () => {
      const out = redact({
        ...baseRecord,
        data: { auth: "Bearer abc.def-ghi_jkl+mno=" },
      });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/logger.redact.rules.bearer */
    it("replaces Bearer (case-insensitive)", () => {
      const out = redact({ ...baseRecord, data: { auth: "bearer abcdefghi" } });
      expect(out.data!.auth).toBe("{bearer}");
    });

    /** @req FR:logging/logger.redact.rules.bearer */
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

  describe("FR:logging/logger.redact.rules.jwt", () => {
    /** @req FR:logging/logger.redact.rules.jwt */
    it("replaces a bare JWT with {jwt}", () => {
      const jwt =
        "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjMifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
      const out = redact({ ...baseRecord, data: { token: jwt } });
      expect(out.data!.token).toBe("{jwt}");
    });

    /** @req FR:logging/logger.redact.rules.jwt */
    it("replaces a JWT embedded in a sentence", () => {
      const jwt = "eyJhbGci.eyJzdWI.SflKxw";
      const out = redact({
        ...baseRecord,
        data: { msg: `received token=${jwt} during refresh` },
      });
      expect(out.data!.msg).toBe("received token={jwt} during refresh");
    });
  });

  /** @req FR:logging/logger.redact */
  it("recursively redacts nested objects", () => {
    const out = redact({
      ...baseRecord,
      data: {
        nested: { deep: { uri: "https://abc.db.example.internal" } },
      },
    });
    const deep = (out.data!.nested as Record<string, unknown>).deep as Record<
      string,
      unknown
    >;
    expect(deep.uri).toBe("{host}");
  });

  /** @req FR:logging/logger.redact */
  it("recursively redacts items inside arrays", () => {
    const out = redact({
      ...baseRecord,
      data: {
        items: ["https://abc.db.example.internal", "safe", "alice@contoso.com"],
      },
    });
    expect(out.data!.items).toEqual(["{host}", "safe", "{email}"]);
  });

  /**
   * @req FR:logging/logger.redact
   * @req FR:logging/logger.redact.error-chain
   */
  it("redacts data.error.message and data.error.stack", () => {
    const out = redact({
      ...baseRecord,
      data: {
        error: {
          code: "X",
          source: "Y",
          message: "failed to query https://abc.db.example.internal",
          stack: "at fn https://abc.db.example.internal:1:1",
        },
      },
    });
    const err = out.data!.error as Record<string, unknown>;
    expect(err.message).toBe("failed to query {host}");
    expect(err.stack).toBe("at fn {host}:1:1");
  });

  /**
   * @req FR:logging/logger.redact
   * @req FR:logging/logger.redact.error-chain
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
            message: "tenant aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee blocked",
          },
        },
      },
    });
    const inner = (out.data!.error as Record<string, unknown>)
      .innerError as Record<string, unknown>;
    expect(inner.message).toBe("tenant {guid} blocked");
    expect(inner.code).toBe("Inner");
  });

  /** @req FR:logging/logger.redact */
  it("handles a record with no data", () => {
    const out = redact({ ...baseRecord });
    expect(out.data).toBeUndefined();
  });

  /** @req FR:logging/logger.redact */
  it("preserves numbers, booleans, and null values verbatim", () => {
    const out = redact({
      ...baseRecord,
      data: { count: 7, flag: true, nada: null },
    });
    expect(out.data).toEqual({ count: 7, flag: true, nada: null });
  });
});
