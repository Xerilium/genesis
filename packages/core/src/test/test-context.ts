import type { Context } from "../context/context.js";
import { Genesis, type GenesisOptions } from "../context/genesis.js";
import { FrozenClock } from "./frozen-clock.js";

/**
 * Options for {@link TestContext.create}. Give a clock, or the year for a frozen clock.
 *
 * @req FR:runtime-conventions/testing.input
 */
export type TestContextOptions = Omit<GenesisOptions, "clock"> &
  ({ clock: NonNullable<GenesisOptions["clock"]> } | { year: number });

/**
 * Builds a fresh Context for a test. Tests never share one.
 *
 * @req FR:runtime-conventions/testing.@api
 * @req FR:runtime-conventions/pattern.tests
 */
export class TestContext {
  /** @req FR:runtime-conventions/testing.context */
  static create(options: TestContextOptions): Context {
    const { extensions, storage } = options;
    const clock =
      "clock" in options ? options.clock : new FrozenClock(options.year);
    return Genesis.create({ extensions, storage, clock });
  }
}
