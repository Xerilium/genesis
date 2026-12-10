import type { LogError } from '../types.js';

/** A `LogError` that also carries the display-only `detail` field. */
export interface TestError extends LogError {
  detail?: string;
}

/** Builds errors for logging tests. */
export class TestErrors {
  static create(
    code: string,
    fields: Partial<Omit<TestError, 'code' | 'message'>> = {},
  ): TestError {
    return { code, message: 'Something went wrong.', ...fields };
  }
}
