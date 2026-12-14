import { afterAll, beforeAll, vi } from "vitest";
import type { Clock } from "../context/clock.js";

/**
 * A clock that reports one fixed instant: 15 June of a year that the caller gives.
 *
 * Mid-June sits inside the year in every time zone, so a formatter that
 * resolves the year in UTC and one that resolves it locally agree.
 *
 * @req FR:runtime-conventions/testing.@api
 * @req FR:runtime-conventions/testing.clock.year
 */
export class FrozenClock implements Clock {
  readonly #instant: Date;

  /**
   * @param year The year of the frozen instant. No default: a test names its year.
   * @req FR:runtime-conventions/testing.clock.zone
   */
  constructor(readonly year: number) {
    this.#instant = new Date(Date.UTC(year, 5, 15));
  }

  now(): Date {
    return new Date(this.#instant);
  }

  /**
   * Pin `Date` for the tests of one file. Call it at the top level of a file,
   * or inside a `describe` to scope it to that block. Only `Date` is faked, so
   * timers and promises behave as they do untouched.
   *
   * @req FR:runtime-conventions/testing.freeze
   * @req FR:runtime-conventions/testing.freeze.scope
   * @req FR:runtime-conventions/testing.freeze.restore
   */
  static freeze(year: number): FrozenClock {
    const clock = new FrozenClock(year);
    beforeAll(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(clock.now());
    });
    afterAll(() => {
      vi.useRealTimers();
    });
    return clock;
  }
}
