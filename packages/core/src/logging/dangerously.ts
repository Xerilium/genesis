import type { Context } from "../context/context.js";
import { Level } from "./level.js";
import { ConsoleProvider } from "./providers/console.js";
import { Redact } from "./redact.js";
import { LoggingSlots } from "./slots.js";
import type { LogRecord } from "./types.js";

export interface DangerousLogOptions {
  /** Attach the durable pseudonymous `userId` from the session. Default `false`. */
  userId?: boolean;
  /** Attach the per-session `sessionId` from the session. Default `false`. */
  sessionId?: boolean;
  /** Skip redaction so `data` is forwarded verbatim. Default `false`. */
  bypassRedaction?: boolean;
}

/**
 * Where a sensitive record goes. The application hands one in at the composition
 * root, so no runtime value (such as a setting a URL can change) picks the destination.
 *
 * @req FR:logging/dangerously.transport
 */
export interface SensitiveTransport {
  send(record: LogRecord): void;
}

/**
 * What {@link Dangerously} reads from its host. The application supplies each
 * reader, so logging never reads a global, a setting store, or the environment.
 *
 * @req FR:logging/dangerously.settings
 */
export interface DangerousSettings {
  /** The raw logging level, as written in settings. */
  level(): string | undefined;
  /** True when the console echo is on. */
  consoleEnabled(): boolean;
  /** True in a development build. */
  development(): boolean;
  /** The transport. When absent, a call only echoes to the console. */
  transport?: SensitiveTransport;
}

/**
 * **DANGER: read before calling.** Side channel for opt-in data that the
 * standard logging pipeline would (correctly) redact or never send.
 *
 * - Only for values the user typed knowing they would be collected (for
 *   example an email entered into a sign-up form). NEVER for identifiers the
 *   system holds internally (account IDs, identity claims, host names, query
 *   text).
 * - Attaching the durable `userId` to a call that bypasses redaction would link
 *   raw personal data to the pseudonymous telemetry anchor.
 * - Every call site needs reviewer sign-off and an entry in the product's
 *   allow-list of call sites.
 * - Defense in depth: the name follows React's `dangerouslySetInnerHTML`, so
 *   "dangerously" is the policy signal for reviewers.
 *
 * The console echo receives the SAME post-redaction/bypass value the transport
 * would: the console provider's `unredacted: true` means it never re-redacts,
 * not that redaction is skipped.
 *
 * @req FR:logging/dangerously.@api
 * @req FR:logging/dangerously.input
 * @req FR:logging/dangerously.record
 * @req FR:logging/dangerously.transport
 * @req FR:logging/dangerously.identifiers
 * @req FR:logging/dangerously.identifiers.empty
 * @req FR:logging/dangerously.redaction
 * @req FR:logging/dangerously.pii-guard
 * @req FR:logging/dangerously.no-provider
 * @req FR:logging/dangerously.no-transport
 * @req FR:logging/dangerously.console
 */
export class Dangerously {
  constructor(
    private readonly context: Context,
    private readonly settings: DangerousSettings,
  ) {}

  log(
    source: string,
    action: string,
    data: Record<string, unknown>,
    options: DangerousLogOptions = {},
  ): void {
    const bypassRedaction = options.bypassRedaction ?? false;
    // @req FR:logging/level.opt-out
    const telemetryEnabled = Level.isTelemetryEnabled(
      Level.parse(this.settings.level() || undefined),
    );
    // Identifier opt-ins are ignored when the user has opted out.
    // @req FR:logging/dangerously.identifiers
    const attachUserId = (options.userId ?? false) && telemetryEnabled;
    const attachSessionId = (options.sessionId ?? false) && telemetryEnabled;

    // `containsRedactable` shares the redaction ruleset, so the guard never
    // drifts from what redaction removes.
    // @req FR:logging/dangerously.pii-guard
    if (
      this.settings.development() &&
      bypassRedaction &&
      (attachUserId || attachSessionId) &&
      Redact.containsRedactable(data)
    ) {
      throw new Error(
        "Dangerously.log: refusing to co-emit redactable personal data with a durable telemetry identifier while bypassing redaction. This links the pseudonymous userId/sessionId to real-world data. Drop the identifier options or stop bypassing redaction.",
      );
    }

    const { transport } = this.settings;
    const consoleEnabled = this.settings.consoleEnabled();
    if (!transport && !consoleEnabled) return;

    const session =
      attachUserId || attachSessionId
        ? this.context.get(LoggingSlots.session).get()
        : { sessionId: "", userId: "" };
    const record: LogRecord = {
      source,
      action,
      actionModifier: "mark",
      data,
      sessionId: attachSessionId ? session.sessionId : "",
      userId: attachUserId ? session.userId : "",
      timestamp: new Date(
        performance.timeOrigin + performance.now(),
      ).toISOString(),
      duration: 0,
    };

    const emitted = bypassRedaction ? record : Redact.record(record);

    // @req FR:logging/dangerously.console
    if (consoleEnabled) new ConsoleProvider().emit(emitted);

    transport?.send(emitted);
  }
}
