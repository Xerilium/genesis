import type { Context } from "../../context/context.js";
import { TestContext } from "../../test/test-context.js";
import type { ActiveI18n } from "../active-i18n.js";
import { I18nExtension } from "../extension.js";
import type { Format } from "../format.js";
import type { I18n } from "../i18n.js";
import type { ConfigReader, I18nLogger } from "../ports.js";
import { I18nSlots } from "../slots.js";

/**
 * The year every frozen-clock fixture lives in. Set `I18N_TEST_YEAR` to run the whole
 * suite in another year: no test may depend on this value.
 */
export const FIXTURE_YEAR = Number(process.env["I18N_TEST_YEAR"] ?? 2026);

export type Settings = Record<string, string | number | boolean>;

export interface Warning {
  source: string;
  action: string;
  code: string;
  properties?: Record<string, unknown>;
}

/**
 * A fresh Context with i18n installed, a settings object a test can swap, and a warning log.
 */
export class TestI18n {
  readonly warnings: Warning[] = [];
  readonly context: Context;
  #settings: Settings;

  private constructor(settings: Settings, year: number) {
    this.#settings = settings;
    const config: ConfigReader = {
      get: (key) =>
        this.#settings[key] === undefined
          ? undefined
          : String(this.#settings[key]),
      isEnabled: (key) =>
        this.#settings[key] === true || this.#settings[key] === "true",
    };
    const logger: I18nLogger = {
      warn: (source, action, code, properties) =>
        void this.warnings.push({ source, action, code, properties }),
    };
    this.context = TestContext.create({
      year,
      extensions: [
        {
          name: "test-i18n-ports",
          install: (builder) =>
            void builder
              .provide(I18nSlots.config, config)
              .provide(I18nSlots.logger, logger),
        },
        new I18nExtension(),
      ],
    });
  }

  static create(
    settings: Settings = {},
    year: number = FIXTURE_YEAR,
  ): TestI18n {
    return new TestI18n({ ...settings }, year);
  }

  /**
   * Replace every setting, like a fresh config load.
   */
  load(settings: Settings = {}): void {
    this.#settings = { ...settings };
  }

  get i18n(): I18n {
    return this.context.get(I18nSlots.i18n);
  }

  get active(): ActiveI18n {
    return this.context.get(I18nSlots.active);
  }

  get format(): Format {
    return this.context.get(I18nSlots.format);
  }
}
