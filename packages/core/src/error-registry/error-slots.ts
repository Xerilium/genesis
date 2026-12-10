import { Slot } from '../context/slot.js';
import type { ErrorRegistry } from './error-registry.js';

/**
 * The slot that the error registry owns.
 *
 * @req FR:error-registry/compose.slot
 */
export class ErrorSlots {
  static readonly registry = new Slot<ErrorRegistry>('errors');
}
