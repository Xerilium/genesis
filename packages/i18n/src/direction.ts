// Primary subtags of right-to-left scripts: Arabic, Hebrew, Persian, Urdu,
// Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Syriac, Samaritan.
const RTL_LANGUAGES = new Set([
  "ar",
  "he",
  "fa",
  "ur",
  "ps",
  "sd",
  "ug",
  "yi",
  "dv",
  "syr",
  "sam",
]);

export type TextDirection = "ltr" | "rtl";

// @req FR:i18n/lang.dir
// @req FR:i18n/lang.dir.@function
// @req FR:i18n/lang.dir.case
export function getTextDirection(language: string): TextDirection {
  // String.split always yields a one-element array minimum, so [0] is always a string.
  const primary = language.toLowerCase().split("-")[0]!;
  return RTL_LANGUAGES.has(primary) ? "rtl" : "ltr";
}
