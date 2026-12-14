/*
  Test support: loads a built docs page into happy-dom and runs the real
  docs/assets/site.js on it. No browser and no network.
*/
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Window } from "happy-dom";
import { parse } from "node-html-parser";

export const DOCS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs",
);
export const REPO = resolve(DOCS, "..");
export const SITE = "https://xerilium.github.io/genesis/";

export const readDoc = (rel: string) => readFileSync(join(DOCS, rel), "utf8");
export const readRepo = (rel: string) => readFileSync(join(REPO, rel), "utf8");
export const parseDoc = (rel: string) => parse(readDoc(rel));

export interface LoadOptions {
  /** Stored values for localStorage. */
  storage?: Record<string, string>;
  /** Media features that match. */
  media?: { dark?: boolean; light?: boolean; reduceMotion?: boolean };
  /** Clipboard writeText; omit to leave the clipboard API out. */
  clipboard?: (text: string) => Promise<void>;
  /** Value that document.execCommand("copy") returns. */
  execCommand?: (cmd: string) => boolean;
  /** Run docs/assets/site.js. */
  runSite?: boolean;
}

export interface LoadedPage {
  window: Window;
  document: Document;
  /** Addresses that script code assigned to location.href. */
  visited: string[];
  /** Text of the live region that script code created. */
  settle: (ms?: number) => Promise<void>;
  close: () => Promise<void>;
}

const GLOBALS = [
  "document",
  "getComputedStyle",
  "MutationObserver",
  "CustomEvent",
  "IntersectionObserver",
  "history",
] as const;

let load = 0;

export const mediaMatcher =
  (media: LoadOptions["media"] = {}) =>
  (query: string) => ({
    matches:
      (/prefers-reduced-motion: reduce/.test(query) &&
        Boolean(media.reduceMotion)) ||
      (/prefers-color-scheme: dark/.test(query) && Boolean(media.dark)) ||
      (/prefers-color-scheme: light/.test(query) && Boolean(media.light)),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });

/** Loads docs/{path}index.html and, by default, docs/assets/site.js. */
export async function loadPage(
  path: string,
  opts: LoadOptions = {},
): Promise<LoadedPage> {
  const window = new Window({
    url: `${SITE}${path}`,
    settings: {
      disableJavaScriptEvaluation: true,
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableComputedStyleRendering: true,
    },
  });
  for (const [k, v] of Object.entries(opts.storage ?? {}))
    window.localStorage.setItem(k, v);
  window.document.write(readDoc(`${path}index.html`));
  window.document.documentElement.className = "js";

  const visited: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const define = (key: string, value: unknown) =>
    Object.defineProperty(g, key, {
      value,
      configurable: true,
      writable: true,
    });
  define("window", window);
  for (const key of GLOBALS)
    define(key, (window as unknown as Record<string, unknown>)[key]);
  define("addEventListener", window.addEventListener.bind(window));
  define("matchMedia", mediaMatcher(opts.media));
  define("localStorage", window.localStorage);
  define("location", {
    hash: "",
    get href() {
      return `${SITE}${path}`;
    },
    set href(v: string) {
      visited.push(v);
    },
  });
  const navigatorStub: Record<string, unknown> = {
    platform: "Linux x86_64",
    hardwareConcurrency: 8,
  };
  if (opts.clipboard) navigatorStub.clipboard = { writeText: opts.clipboard };
  define("navigator", navigatorStub);
  define("fetch", async (url: string) => ({
    json: async () => JSON.parse(readFileSync(fileUrlPath(url), "utf8")),
  }));
  if (opts.execCommand)
    (window.document as unknown as Record<string, unknown>).execCommand =
      opts.execCommand;

  if (opts.runSite !== false)
    await import(
      `${pathToFileURL(join(DOCS, "assets/site.js")).href}?load=${++load}`
    );

  return {
    window,
    document: window.document as unknown as Document,
    visited,
    settle: (ms = 60) => new Promise((r) => setTimeout(r, ms)),
    close: async () => {
      await window.happyDOM.close();
    },
  };
}

function fileUrlPath(url: string): string {
  return url.startsWith("file:") ? fileURLToPath(url) : join(DOCS, url);
}

/** Runs the inline script that sets the mode, as the browser does before first paint. */
export function runModeScript(
  page: string,
  opts: Pick<LoadOptions, "storage" | "media"> = {},
): string {
  const root = parse(readDoc(`${page}index.html`));
  const script = root
    .querySelectorAll("head script")
    .find((s) => !s.getAttribute("src"));
  if (!script) throw new Error("no inline script in head");
  const attrs: Record<string, string> = {};
  const store = opts.storage ?? {};
  const el = {
    setAttribute: (k: string, v: string) => (attrs[k] = v),
    className: "",
  };
  new Function("localStorage", "matchMedia", "document", script.text)(
    { getItem: (k: string) => store[k] ?? null },
    mediaMatcher(opts.media),
    { documentElement: el },
  );
  return attrs["data-gen-mode"] ?? "";
}

/** Runs docs/mockups/mockups.js against a loaded page, as the browser does. */
export function runMockupsScript(
  loaded: LoadedPage,
  media: LoadOptions["media"] = {},
): void {
  const code = readDoc("mockups/mockups.js");
  const w = loaded.window as unknown as Record<string, unknown>;
  new Function("document", "localStorage", "matchMedia", code)(
    loaded.document,
    w.localStorage,
    mediaMatcher(media),
  );
}

export function key(
  loaded: LoadedPage,
  target: Element | Document,
  k: string,
  init: Record<string, unknown> = {},
): void {
  target.dispatchEvent(
    new (
      loaded.window as unknown as { KeyboardEvent: typeof KeyboardEvent }
    ).KeyboardEvent("keydown", {
      key: k,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  );
}
