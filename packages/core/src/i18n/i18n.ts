import i18next, {
  type i18n as I18nInstance,
  type PostProcessorModule,
  type Resource,
} from "i18next";
import { initReactI18next } from "react-i18next";
import type { Context } from "../context/context.js";
import { pseudoPloc, pseudoEmpty } from "./pseudo.js";
import { I18nSlots } from "./slots.js";

const LANG_KEY = "i18n.lang";
// When this setting is off, the dev-only pseudo-locales are inert — set it only in non-production
// config so a crafted `?i18n.lang=qps-empty` URL cannot blank a live UI.
const PSEUDO_LOC_KEY = "i18n.enablePseudoLoc";
const DEFAULT_LANG = "en";
const NAMESPACE = "translation";
const SOURCE = "I18n";

// A flat or nested catalog of string values, keyed by dot path through nested objects.
// @req FR:i18n/$catalog
export type Catalog = Record<string, unknown>;

export interface InitI18nOptions {
  en: Catalog;
  loadLanguage?: (language: string) => Promise<Catalog | null>;
}

/**
 * Collapses the doubled period where an interpolated value ending in `.` (a German
 * `Sept.`) meets the period its sentence puts after the placeholder.
 * @req FR:i18n/strings.terminal-period
 */
const terminalPeriod: PostProcessorModule = {
  type: "postProcessor",
  name: "terminal-period",
  process(
    value: string,
    _key: string | string[],
    options: Record<string, unknown>,
  ): string {
    let out = value;
    for (const v of Object.values(options)) {
      if (typeof v === "string" && v.endsWith("."))
        out = out.replaceAll(`${v}.`, v);
    }
    return out;
  },
};

// Pseudo-locales are derived from English at runtime via a post-processor — they are not catalogs.
const PSEUDO_LOCALES: Record<string, string> = {
  "qps-ploc": pseudoPloc.name,
  "qps-empty": pseudoEmpty.name,
};

/**
 * Creates the i18n instance for the app and records it as the active one.
 *
 * @req FR:i18n/strings.@api
 * @req NFR:i18n/i18n.deps
 */
export class I18n {
  constructor(private readonly context: Context) {}

  // Load a non-English catalog, tolerating a region subtag: `fr-FR` falls back to `fr`.
  // A loader rejection or a fully-missing catalog resolves to null so init falls through to English.
  private async loadCatalog(
    active: string,
    loadLanguage: (language: string) => Promise<Catalog | null>,
  ): Promise<Catalog | null> {
    const logger = this.context.get(I18nSlots.logger);
    const candidates = active.includes("-")
      ? [active, active.split("-")[0]!]
      : [active];
    for (const candidate of candidates) {
      try {
        const catalog = await loadLanguage(candidate);
        if (catalog) return catalog;
      } catch (error) {
        /**
         * Source: the app-supplied loadLanguage (dynamic import — network or JSON parse).
         * Reason: a missing or malformed catalog must not abort startup.
         * Action: log and continue; init falls through to the bundled English catalog.
         */
        logger.warn(SOURCE, "LoadCatalog", "CatalogLoadFailed", {
          exception: error,
          language: candidate,
        });
      }
    }
    logger.warn(SOURCE, "LoadCatalog", "CatalogMissing", { language: active });
    return null;
  }

  /**
   * Creates the i18n instance and records it as the active one.
   *
   * @req FR:i18n/strings.input
   * @req FR:i18n/strings.lookup
   * @req FR:i18n/strings.active-only
   * @req FR:i18n/strings.active-only.no-inactive
   * @req FR:i18n/lang.resolution
   * @req FR:i18n/lang.default
   * @req FR:i18n/strings.pseudoloc
   * @req FR:i18n/strings.pseudoloc.disabled
   * @req FR:i18n/strings.warnings
   * @req FR:i18n/strings.active-only.region
   */
  async init(options: InitI18nOptions): Promise<I18nInstance> {
    const config = this.context.get(I18nSlots.config);
    const logger = this.context.get(I18nSlots.logger);
    const requested = config.get(LANG_KEY) || DEFAULT_LANG;
    const pseudoEnabled = config.isEnabled(PSEUDO_LOC_KEY);
    const pseudo = pseudoEnabled ? PSEUDO_LOCALES[requested] : undefined;
    // A pseudo-locale request that is not enabled is treated as an unknown language → English.
    const active =
      pseudo || !PSEUDO_LOCALES[requested] ? requested : DEFAULT_LANG;

    const resources: Resource = { en: { [NAMESPACE]: options.en } };

    if (!pseudo && active !== DEFAULT_LANG && options.loadLanguage) {
      const catalog = await this.loadCatalog(active, options.loadLanguage);
      if (catalog) resources[active] = { [NAMESPACE]: catalog };
    }

    // English renders for a language with no loaded catalog, so the instance must report
    // English too — `lang`/`dir` and every `getLanguage` consumer read it.
    // @req FR:i18n/lang.default.rendered
    const rendered =
      resources[active] || active.split("-")[0] === DEFAULT_LANG
        ? active
        : DEFAULT_LANG;

    const instance = i18next.createInstance();
    instance
      .use(terminalPeriod)
      .use(pseudoPloc)
      .use(pseudoEmpty)
      .use(initReactI18next);

    await instance.init({
      // A pseudo-locale has no resources of its own; it reads English and post-processes it.
      lng: pseudo ? DEFAULT_LANG : rendered,
      fallbackLng: DEFAULT_LANG,
      defaultNS: NAMESPACE,
      resources,
      // React already escapes text nodes on render — i18next's own HTML-escaping
      // (on by default, meant for non-React templating) would otherwise ALSO
      // encode interpolated values (a URL's `/` → `&#x2F;`), and
      // React renders that escaped string as literal text instead of undoing
      // it. `initReactI18next` does not set this for you.
      interpolation: { escapeValue: false },
      // Activate the matching post-processor for the active pseudo-locale.
      postProcess: pseudo
        ? [terminalPeriod.name, pseudo]
        : [terminalPeriod.name],
      // A missing key signals in telemetry instead of silently rendering the raw dotted path.
      saveMissing: true,
      missingKeyHandler: (lngs, ns, key) => {
        logger.warn(SOURCE, "ResolveString", "MissingKey", {
          key,
          namespace: ns,
          language: lngs.join(","),
        });
      },
    });

    this.context.get(I18nSlots.active).set(instance);
    return instance;
  }
}
