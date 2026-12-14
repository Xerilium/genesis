import type { ConfigEnvironment, SessionStore } from "./types.js";

/**
 * The parts of a browser `window` that the config area reads. The caller passes
 * its own page object, so core never reads a global object.
 */
export interface BrowserWindow {
  readonly location: { readonly search: string; readonly hostname: string };
  readonly sessionStorage: SessionStore;
  readonly Event: new (type: string) => object;
  dispatchEvent(event: object): boolean;
}

/**
 * The browser page as a {@link ConfigEnvironment}. Build it at the composition
 * root with `new BrowserEnvironment(window)`.
 *
 * @req FR:config-settings/context.@function
 * @req FR:config-settings/context.browser
 */
export class BrowserEnvironment implements ConfigEnvironment {
  constructor(private readonly page: BrowserWindow) {}

  get search(): string {
    return this.page.location.search;
  }

  get hostname(): string {
    return this.page.location.hostname;
  }

  get session(): SessionStore {
    return this.page.sessionStorage;
  }

  /** @req FR:config-settings/context.browser.dispatch */
  dispatch(event: string): void {
    this.page.dispatchEvent(new this.page.Event(event));
  }
}
