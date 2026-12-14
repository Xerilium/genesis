// Primary subtags of right-to-left scripts: Arabic, Hebrew, Persian, Urdu,
// Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Syriac, Samaritan.
const RTL_LANGUAGES: readonly string[] = [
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
];

/**
 * @req FR:i18n/$text-direction
 */
export type TextDirection = "ltr" | "rtl";

export class Direction {
  /**
   * @req FR:i18n/lang.dir
   */
  static of(language: string): TextDirection {
    // String.split always yields a one-element array minimum, so [0] is always a string.
    const primary = language.toLowerCase().split("-")[0]!;
    return RTL_LANGUAGES.includes(primary) ? "rtl" : "ltr";
  }
}
