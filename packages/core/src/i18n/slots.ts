import { Slot } from '../context/slot.js';
import type { ActiveI18n } from './active-i18n.js';
import type { Format } from './format.js';
import type { I18n } from './i18n.js';
import type { ConfigReader, I18nLogger } from './ports.js';

/**
 * The slots that the i18n area owns.
 *
 * @req FR:i18n/context.slots
 */
export class I18nSlots {
  static readonly i18n = new Slot<I18n>('i18n');
  static readonly active = new Slot<ActiveI18n>('i18n.active');
  static readonly format = new Slot<Format>('i18n.format');
  static readonly config = new Slot<ConfigReader>('i18n.config');
  static readonly logger = new Slot<I18nLogger>('i18n.logger');
}
