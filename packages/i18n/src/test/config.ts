import { configureI18n, type I18nLogger } from "../runtime";

export type Warning = {
  source: string;
  code: string;
  context?: Record<string, unknown>;
};

/** Applies a flat settings object as the i18n config reader. Test-only. */
export function loadConfig(
  values: Record<string, string | number | boolean> = {},
  logger?: I18nLogger,
): void {
  const raw = (key: string) => values[key];
  configureI18n({
    config: {
      get: (key) => (raw(key) === undefined ? undefined : String(raw(key))),
      isEnabled: (key) => raw(key) === true || raw(key) === "true",
      getNumber: (key) =>
        raw(key) === undefined ? undefined : Number(raw(key)),
    },
    logger,
  });
}

/** A logger that records each warning. Test-only. */
export function recordingLogger(): { logger: I18nLogger; warnings: Warning[] } {
  const warnings: Warning[] = [];
  return {
    warnings,
    logger: {
      warn: (source, code, context) =>
        void warnings.push({ source, code, context }),
    },
  };
}
