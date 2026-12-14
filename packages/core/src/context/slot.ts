/**
 * A typed key that names one service on a Context.
 *
 * Two slots are the same slot only when they are the same object, so two areas
 * can pick the same name without a clash.
 *
 * @req FR:runtime-conventions/context.slot
 * @req FR:runtime-conventions/context.slot.identity
 * @req FR:runtime-conventions/$slot
 */
export class Slot<T> {
  /** Carries `T` in the type. Never set at run time. */
  declare readonly valueType?: T;

  /** @param name Shown in error messages. Not unique. */
  constructor(readonly name: string) {}
}
