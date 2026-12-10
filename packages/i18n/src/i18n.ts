import i18next, {
  type i18n as I18nInstance,
  type Module,
  type Resource,
} from "i18next";
import { setActiveI18n } from "./activeI18n";
import { pseudoPloc, pseudoEmpty } from "./pseudo";
import {
  configureI18n,
  getConfigReader,
  getI18nLogger,
  type ConfigReader,
  type I18nLogger,
} from "./runtime";

const LANG_KEY = "i18n.lang";
// When this setting is off, the dev-only pseudo-locales are inert — set it only in non-production
// config so a crafted `?i18n.lang=qps-empty` URL cannot blank a live UI.
const PSEUDO_LOC_KEY = "i18n.enablePseudoLoc";
const DEFAULT_LANG = "en";
const NAMESPACE = "translation";

// `i18n` (lowercase) is the canonical source name in every warning.
const SOURCE = "i18n";

// A flat or nested catalog of string values, keyed by dot path through nested objects.
export type Catalog = Record<string, unknown>;

export interface InitI18nOptions {
  en: Catalog;
  loadLanguage?: (language: string) => Promise<Catalog | null>;
  /** Settings reader; omitted keeps the reader set by `configureI18n`. */
  config?: ConfigReader;
  /** Warning sink; omitted keeps the logger set by `configureI18n`. */
  logger?: I18nLogger;
  /** i18next plugins for the instance, such as a UI framework binding. */
  use?: Module[];
}

// Pseudo-locales are derived from English at runtime via a post-processor — they are not catalogs.
const PSEUDO_LOCALES: Record<string, string> = {
  "qps-ploc": pseudoPloc.name,
  "qps-empty": pseudoEmpty.name,
};

// Load a non-English catalog, tolerating a region subtag: `fr-FR` falls back to `fr`.
// A loader rejection or a fully-missing catalog resolves to null so init falls through to English.
async function loadCatalog(
  active: string,
  loadLanguage: (language: string) => Promise<Catalog | null>,
): Promise<Catalog | null> {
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
      getI18nLogger().warn(SOURCE, "CatalogLoadFailed", {
        language: candidate,
        exception: error,
      });
    }
  }
  getI18nLogger().warn(SOURCE, "CatalogMissing", { language: active });
  return null;
}

// @req FR:i18n/strings.@function
// @req FR:i18n/strings.lookup
// @req FR:i18n/strings.active-only
// @req FR:i18n/strings.active-only.no-inactive
// @req FR:i18n/strings.active-only.region
// @req FR:i18n/strings.active-only.failure
// @req FR:i18n/lang.resolution
// @req FR:i18n/lang.default
// @req FR:i18n/strings.pseudoloc
// @req FR:i18n/strings.pseudoloc.inert
// @req FR:i18n/runtime.init
export async function initI18n(
  options: InitI18nOptions,
): Promise<I18nInstance> {
  if (options.config || options.logger) {
    configureI18n({
      config: options.config ?? getConfigReader(),
      logger: options.logger ?? getI18nLogger(),
    });
  }
  const config = getConfigReader();
  const requested = config.get(LANG_KEY) || DEFAULT_LANG;
  const pseudoEnabled = config.isEnabled(PSEUDO_LOC_KEY);
  const pseudo = pseudoEnabled ? PSEUDO_LOCALES[requested] : undefined;
  // A pseudo-locale request that is not enabled is treated as an unknown language → English.
  const active =
    pseudo || !PSEUDO_LOCALES[requested] ? requested : DEFAULT_LANG;

  const resources: Resource = { en: { [NAMESPACE]: options.en } };

  if (!pseudo && active !== DEFAULT_LANG && options.loadLanguage) {
    const catalog = await loadCatalog(active, options.loadLanguage);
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
  instance.use(pseudoPloc).use(pseudoEmpty);
  // @req FR:i18n/runtime.framework
  for (const plugin of options.use ?? []) instance.use(plugin);

  await instance.init({
    // A pseudo-locale has no resources of its own; it reads English and post-processes it.
    lng: pseudo ? DEFAULT_LANG : rendered,
    fallbackLng: DEFAULT_LANG,
    defaultNS: NAMESPACE,
    resources,
    // A UI framework escapes text nodes on render. i18next's own HTML-escaping would encode
    // interpolated values a second time (`/` → `&#x2F;`) and render the entity as literal text.
    // @req FR:i18n/strings.interpolate
    interpolation: { escapeValue: false },
    // @req FR:i18n/strings.pseudoloc — activate the matching post-processor for the active pseudo-locale
    postProcess: pseudo ? [pseudo] : [],
    // A missing key signals in telemetry instead of silently rendering the raw dotted path.
    saveMissing: true,
    missingKeyHandler: (lngs, ns, key) => {
      // @req FR:i18n/strings.missing-key
      getI18nLogger().warn(SOURCE, "CatalogKeyMissing", {
        key,
        namespace: ns,
        language: lngs.join(","),
      });
    },
  });

  setActiveI18n(instance);
  return instance;
}
