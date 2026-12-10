/**
 * One setting value.
 *
 * @req FR:config-settings/$value
 */
export type Value = string | number | boolean;

/**
 * One provider layer: a flat dict of setting values by key.
 *
 * @req FR:config-settings/$dict
 */
export type Dict = Record<string, Value>;

/**
 * The logger that the config area writes to. It is a narrow interface, so the
 * logging area can supply its own logger without a dependency from config to
 * logging.
 *
 * @req FR:config-settings/context.logger
 */
export interface ConfigLogger {
  trace(action: string, data?: Record<string, unknown>): void;
  warn(action: string): void;
  error(action: string, error: unknown, data?: Record<string, unknown>): void;
}

/**
 * Per-tab string store that can list its keys. The browser `sessionStorage` fits it.
 *
 * @req FR:config-settings/context.environment
 */
export interface SessionStore {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * What the config area reads from a browser page. A runtime with no page
 * registers none, and the querystring provider then does nothing.
 *
 * Each member is read when it is used, never cached, so a page that changes its
 * URL or its storage between two reads shows the new state.
 *
 * @req FR:config-settings/$config-environment
 * @req FR:config-settings/context.environment
 */
export interface ConfigEnvironment {
  /** The URL search string, with or without the leading `?`. */
  readonly search: string;
  /** The host name that serves the page. */
  readonly hostname: string;
  /** The per-tab store that mirrors the querystring overrides. */
  readonly session: SessionStore;
  /** Dispatch a DOM event of this name on the page. */
  dispatch(event: string): void;
}
