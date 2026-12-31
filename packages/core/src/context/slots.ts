import type { Clock } from "./clock.js";
import type { KeyValueStore } from "./key-value-store.js";
import { Slot } from "./slot.js";

/**
 * The slots that core owns. Each runtime area owns the slot for its own service.
 *
 * @req FR:runtime-conventions/builtin.@api
 * @req FR:runtime-conventions/context.slot.owner
 * @req FR:runtime-conventions/pattern.unit.namespace
 */
export class Slots {
  static readonly clock = new Slot<Clock>("clock");
  static readonly storage = new Slot<KeyValueStore>("storage");
}
