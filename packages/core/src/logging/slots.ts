import { Slot } from '../context/slot.js';
import type { Dangerously } from './dangerously.js';
import type { LogRegistry } from './registry.js';
import type { LogSession } from './session.js';

/**
 * The slots that logging owns.
 *
 * @req FR:logging/context.slots
 */
export class LoggingSlots {
  static readonly registry = new Slot<LogRegistry>('logging.registry');
  static readonly session = new Slot<LogSession>('logging.session');
  static readonly dangerously = new Slot<Dangerously>('logging.dangerously');
}
