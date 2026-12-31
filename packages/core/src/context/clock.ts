/**
 * Source of the current time.
 *
 * @req FR:runtime-conventions/builtin.clock
 * @req FR:runtime-conventions/$clock
 */
export interface Clock {
  now(): Date;
}

/**
 * Clock that reads the system time.
 *
 * @req FR:runtime-conventions/pattern.names.types
 */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
