// @req FR:error-registry/$error-code
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface RegisteredErrorCodes {}

/**
 * Resolves to `never` when no content package has augmented the interface —
 * intentional, so that `AppError.create(...)` fails to typecheck in a
 * consumer that has not loaded any content package's typed augmentation.
 *
 * @req FR:error-registry/$error-code
 */
export type ErrorCode = keyof RegisteredErrorCodes & string;
