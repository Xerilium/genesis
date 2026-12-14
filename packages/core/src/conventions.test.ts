import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as core from "./index.js";
import config from "../vitest.config.js";
import { Context } from "./context/context.js";
import { Genesis } from "./context/genesis.js";
import { Slot } from "./context/slot.js";

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SRC, "..");

// A capability written to the pattern: state on the instance, services from the Context.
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

  static readonly clock = new Slot<{ now(): Date }>("counter-clock");
}

function build(date: Date): Context {
  return Genesis.create({
    extensions: [
      {
        name: "counter",
        install: (builder) =>
          void builder.provide(Counter.clock, { now: () => date }),
      },
    ],
  });
}

describe("the runtime pattern in core", () => {
  // @req FR:runtime-conventions/pattern.unit.class
  it("lets a class receive its Context through its constructor", () => {
    const counter = new Counter(build(new Date(0)));
    expect(counter.stamp()).toBe("1970-01-01T00:00:00.000Z");
  });

  // @req FR:runtime-conventions/pattern.state.owner
  it("keeps state in the instance, so two instances never share it", () => {
    const context = build(new Date(0));
    const first = new Counter(context);
    const second = new Counter(context);
    first.next();
    expect(first.next()).toBe(2);
    expect(second.next()).toBe(1);
  });

  // @req FR:runtime-conventions/pattern.state.shared
  it("holds shared state on the Context and keeps two Contexts apart", () => {
    const first = build(new Date(0));
    const second = build(new Date(86_400_000));
    expect(new Counter(first).stamp()).not.toBe(new Counter(second).stamp());
  });

  // @req FR:runtime-conventions/pattern.cycles
  it("breaks a cycle between two areas by passing the Context", () => {
    class Alpha {
      static readonly slot = new Slot<Alpha>("alpha");
      constructor(private readonly context: Context) {}
      name(): string {
        return "alpha";
      }
      beta(): Beta {
        return this.context.get(Beta.slot);
      }
    }
    class Beta {
      static readonly slot = new Slot<Beta>("beta");
      constructor(private readonly context: Context) {}
      alpha(): Alpha {
        return this.context.get(Alpha.slot);
      }
    }
    const context = Genesis.create({
      extensions: [
        {
          name: "cycle",
          install: (builder) =>
            void builder
              .provideFactory(Alpha.slot, (ctx) => new Alpha(ctx))
              .provideFactory(Beta.slot, (ctx) => new Beta(ctx)),
        },
      ],
    });
    expect(context.get(Alpha.slot).beta().alpha().name()).toBe("alpha");
  });

  // @req FR:runtime-conventions/pattern.global
  it("reads no service from a global", () => {
    const files = (fs.readdirSync(SRC, { recursive: true }) as string[])
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .filter((f) => !f.startsWith("test"));
    for (const file of files) {
      const source = fs.readFileSync(path.join(SRC, file), "utf8");
      expect(source, file).not.toMatch(/\b(globalThis|window|self|global)\./);
    }
  });

  // @req FR:runtime-conventions/pattern.names
  // @req FR:runtime-conventions/pattern.names.types
  it("exposes one public name for each concept", () => {
    const names = Object.keys(core);
    expect(names).toEqual(
      expect.arrayContaining([
        "Context",
        "ContextBuilder",
        "Genesis",
        "Slot",
        "Slots",
      ]),
    );
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
  });

  // @req FR:runtime-conventions/pattern.exports
  // @req FR:runtime-conventions/pattern.tests.reset
  it("exports no loose function and no reset", () => {
    for (const [name, value] of Object.entries(core)) {
      if (typeof value === "function")
        expect(String(value), name).toMatch(/^class\b/);
      expect(name).not.toMatch(/^_+reset/i);
    }
  });

  // @req FR:runtime-conventions/pattern.unit.helper
  // @req FR:runtime-conventions/pattern.unit.namespace
  it("groups stateless helpers as static members of named classes", () => {
    expect(typeof Genesis.create).toBe("function");
    expect(typeof core.Slots.clock).toBe("object");
  });

  // @req FR:runtime-conventions/tooling.@pkg.areas
  it("holds each runtime area under src/<area>", () => {
    expect(fs.statSync(path.join(SRC, "context")).isDirectory()).toBe(true);
  });

  // @req FR:runtime-conventions/context.@api
  it("builds a Context with Genesis.create", () => {
    expect(Genesis.create()).toBeInstanceOf(Context);
  });

  // @req FR:runtime-conventions/context.sealed
  it("has a Context type with no registration method", () => {
    expect(Object.getOwnPropertyNames(Context.prototype).sort()).toEqual([
      "constructor",
      "get",
      "has",
    ]);
  });

  // @req NFR:runtime-conventions/core.deps
  it("lists a runtime dependency only when shipped source imports it", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, "package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
    };
    const sources = (fs.readdirSync(SRC, { recursive: true }) as string[])
      .filter(
        (f) =>
          f.endsWith(".ts") && !f.endsWith(".test.ts") && !f.startsWith("test"),
      )
      .map((f) => fs.readFileSync(path.join(SRC, f), "utf8"));
    for (const dependency of Object.keys(pkg.dependencies ?? {})) {
      expect(
        sources.some(
          (s) =>
            s.includes(`from "${dependency}`) ||
            s.includes(`from '${dependency}`),
        ),
        dependency,
      ).toBe(true);
    }
  });
});

describe("the core package quality bar", () => {
  // @req NFR:runtime-conventions/core.coverage
  it("requires 100% coverage on every axis", () => {
    const coverage = config.test?.coverage as
      | { thresholds?: unknown }
      | undefined;
    expect(coverage?.thresholds).toEqual({
      lines: 100,
      functions: 100,
      statements: 100,
      branches: 100,
    });
  });
});
