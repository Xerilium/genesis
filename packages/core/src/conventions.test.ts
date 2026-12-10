import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as core from './index.js';
import { Context } from './context/context.js';
import { Genesis } from './context/genesis.js';
import { Slot } from './context/slot.js';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SRC, '..');

/** A capability written to the pattern: state on the instance, services from the Context. */
class Counter {
  #count = 0;

  constructor(private readonly context: Context) {}

  next(): number {
    this.#count += 1;
    return this.#count;
  }

  stamp(): string {
    return this.context.get(Counter.clock).now().toISOString();
  }

  static readonly clock = new Slot<{ now(): Date }>('counter-clock');
}

function build(date: Date): Context {
  return Genesis.create({
    extensions: [
      {
        name: 'counter',
        install: (builder) => void builder.provide(Counter.clock, { now: () => date }),
      },
    ],
  });
}

describe('the runtime pattern in core', () => {
  // @req FR:runtime-conventions/pattern.unit.class
  it('lets a class receive its Context through its constructor', () => {
    const counter = new Counter(build(new Date(0)));
    expect(counter.stamp()).toBe('1970-01-01T00:00:00.000Z');
  });

  // @req FR:runtime-conventions/pattern.state.owner
  it('keeps state in the instance, so two instances never share it', () => {
    const context = build(new Date(0));
    const first = new Counter(context);
    const second = new Counter(context);
    first.next();
    expect(first.next()).toBe(2);
    expect(second.next()).toBe(1);
  });

  // @req FR:runtime-conventions/pattern.state.shared
  it('holds shared state on the Context and keeps two Contexts apart', () => {
    const first = build(new Date(0));
    const second = build(new Date(86_400_000));
    expect(new Counter(first).stamp()).not.toBe(new Counter(second).stamp());
  });

  // @req FR:runtime-conventions/pattern.cycles
  it('breaks a cycle between two areas by passing the Context', () => {
    class Alpha {
      static readonly slot = new Slot<Alpha>('alpha');
      constructor(private readonly context: Context) {}
      name(): string {
        return 'alpha';
      }
      beta(): Beta {
        return this.context.get(Beta.slot);
      }
    }
    class Beta {
      static readonly slot = new Slot<Beta>('beta');
      constructor(private readonly context: Context) {}
      alpha(): Alpha {
        return this.context.get(Alpha.slot);
      }
    }
    const context = Genesis.create({
      extensions: [
        {
          name: 'cycle',
          install: (builder) =>
            void builder
              .provideFactory(Alpha.slot, (ctx) => new Alpha(ctx))
              .provideFactory(Beta.slot, (ctx) => new Beta(ctx)),
        },
      ],
    });
    expect(context.get(Alpha.slot).beta().alpha().name()).toBe('alpha');
  });

  // @req FR:runtime-conventions/pattern.global
  it('reads no service from a global', () => {
    const files = (fs.readdirSync(SRC, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .filter((f) => !f.startsWith('test'));
    for (const file of files) {
      const source = fs.readFileSync(path.join(SRC, file), 'utf8');
      expect(source, file).not.toMatch(/\b(globalThis|window|self|global)\./);
    }
  });

  // @req FR:runtime-conventions/pattern.names
  // @req FR:runtime-conventions/pattern.names.types
  it('exposes one public name for each concept', () => {
    expect(Object.keys(core).sort()).toEqual([
      'BufferProvider',
      'ConsoleProvider',
      'Context',
      'ContextBuilder',
      'ContextError',
      'Dangerously',
      'Genesis',
      'Level',
      'LogRegistry',
      'LogSession',
      'Logger',
      'LoggingExtension',
      'LoggingSlots',
      'MemoryStore',
      'Redact',
      'Slot',
      'Slots',
      'SystemClock',
    ]);
  });

  // @req FR:runtime-conventions/pattern.exports
  // @req FR:runtime-conventions/pattern.tests.reset
  it('exports only classes', () => {
    for (const [name, value] of Object.entries(core)) {
      expect(name).not.toMatch(/^_+reset/i);
      // A namespace object holds only functions.
      if (typeof value === 'object') {
        for (const [member, fn] of Object.entries(value)) {
          expect(typeof fn, `${name}.${member}`).toBe('function');
        }
        continue;
      }
      expect(String(value), name).toMatch(/^class\b/);
    }
  });

  // @req FR:runtime-conventions/pattern.unit.helper
  // @req FR:runtime-conventions/pattern.unit.namespace
  it('groups stateless helpers as static members of named classes', () => {
    expect(typeof Genesis.create).toBe('function');
    expect(typeof core.Slots.clock).toBe('object');
  });

  // @req FR:runtime-conventions/tooling.@pkg.areas
  it('holds each runtime area under src/<area>', () => {
    expect(fs.statSync(path.join(SRC, 'context')).isDirectory()).toBe(true);
  });

  // @req FR:runtime-conventions/context.@api
  it('builds a Context with Genesis.create', () => {
    expect(Genesis.create()).toBeInstanceOf(Context);
  });

  // @req FR:runtime-conventions/context.sealed
  it('has a Context type with no registration method', () => {
    expect(Object.getOwnPropertyNames(Context.prototype).sort()).toEqual([
      'constructor',
      'get',
      'has',
    ]);
  });

  // @req NFR:runtime-conventions/core.deps
  it('declares no runtime dependency', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    expect(pkg['dependencies']).toBeUndefined();
  });
});

describe('the core package quality bar', () => {
  // @req NFR:runtime-conventions/core.coverage
  it('requires 100% coverage on every axis', () => {
    const config = fs.readFileSync(path.join(ROOT, 'vitest.config.ts'), 'utf8');
    expect(config).toMatch(
      /thresholds:\s*\{\s*lines: 100,\s*functions: 100,\s*statements: 100,\s*branches: 100\s*\}/,
    );
  });
});
