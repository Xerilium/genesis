// A config layer: flat keys to string values.
export type ConfigLayer = Record<string, string>;

// Layered between app defaults and the querystring so an explicit override wins.
// @req FR:i18n/lang.browser
// @req FR:i18n/lang.browser.empty
export function browserLocale(): ConfigLayer {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  const tag = (nav?.languages?.[0] ?? nav?.language ?? "").trim();
  // No browser language: contribute nothing, leaving lower config layers in effect.
  if (!tag) return {};
  return {
    "i18n.lang": tag.split("-")[0]!,
    "i18n.region": tag,
  };
}
