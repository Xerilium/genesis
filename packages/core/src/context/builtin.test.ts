import { describe, expect, it, vi } from 'vitest';
import { SystemClock } from './clock.js';
import { MemoryStore } from './memory-store.js';
import { Slots } from './slots.js';

describe('Slots', () => {
  // @req FR:runtime-conventions/builtin.@api
  // @req FR:runtime-conventions/context.slot.owner
  it('names the clock and storage slots', () => {
    expect(Slots.clock.name).toBe('clock');
    expect(Slots.storage.name).toBe('storage');
  });
});

describe('SystemClock', () => {
  // @req FR:runtime-conventions/builtin.clock
  // @req FR:runtime-conventions/$clock
  it('returns the current time as a Date', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(Date.UTC(2000, 0, 2)));
    try {
      expect(new SystemClock().now()).toEqual(new Date(Date.UTC(2000, 0, 2)));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('MemoryStore', () => {
  // @req FR:runtime-conventions/builtin.storage
  // @req FR:runtime-conventions/$key-value-store
  it('sets, gets, and removes a string value', () => {
    const store = new MemoryStore();
    store.setItem('a', '1');
    expect(store.getItem('a')).toBe('1');
    store.removeItem('a');
    expect(store.getItem('a')).toBeNull();
  });

  // @req FR:runtime-conventions/builtin.storage.missing
  it('returns null for a key that is not set', () => {
    expect(new MemoryStore().getItem('missing')).toBeNull();
  });

  // @req FR:runtime-conventions/builtin.storage.instance
  it('keeps values in the instance, never in the module', () => {
    const first = new MemoryStore();
    first.setItem('a', '1');
    expect(new MemoryStore().getItem('a')).toBeNull();
  });
});
