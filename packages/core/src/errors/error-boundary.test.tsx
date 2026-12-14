// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import type { Context } from "../context/context.js";
import {
  ErrorTestContexts,
  type LoggedRecord,
} from "../test/error-fixtures.js";
import { AppError, ExternalError } from "./app-error.js";
import { ErrorBoundary } from "./error-boundary.js";

afterEach(cleanup);

// One Context for tests that only read the rendered output.
const { context, errors } = ErrorTestContexts.create();

// Thrown to verify the boundary passes an already-AppError through unchanged.
// Using ExternalError lets us pick an arbitrary `code` for the assertion
// without forcing it into the registry.
function Bomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new ExternalError("QueryFailed", "boom", "test");
  return <div>ok</div>;
}

function NativeBomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error("native error");
  return <div>ok</div>;
}

function StringBomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw "string error";
  return <div>ok</div>;
}

// Throws an AppError wrapping an ExternalError with a distinct inner message,
// so the Details disclosure exercises the inner-message branch.
function NestedBomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    const inner = new ExternalError(
      "UpstreamDenied",
      "Upstream said no.",
      "Upstream",
    );
    throw errors.create("WidgetFailed", { status: 403 }, { innerError: inner });
  }
  return <div>ok</div>;
}

/**
 * Render the tree against a fresh Context and return the `error`-level records
 * it logged, in emission order. The boundary takes its logger from the
 * Context, so emissions are observed through the logger that the Context gives.
 */
function captureErrors(
  build: (context: Context) => React.ReactElement,
): LoggedRecord[] {
  const records: LoggedRecord[] = [];
  const fresh = ErrorTestContexts.create({ records });
  render(build(fresh.context));
  return records.filter((r) => r.level === "error");
}

describe("ErrorBoundary", () => {
  // @req FR:error-handling/unhandled.@error-boundary
  // @req FR:error-handling/unhandled.input
  it("accepts children and optional onError prop", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary context={context} onError={onError}>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  // @req FR:error-handling/unhandled.boundary
  // @req FR:error-handling/unhandled.output
  it("renders children when no error", () => {
    render(
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeInTheDocument();
  });

  // @req FR:error-handling/unhandled.boundary
  it("catches errors thrown in subtree", () => {
    const onError = vi.fn();
    expect(() =>
      render(
        <ErrorBoundary context={context} onError={onError}>
          <Bomb shouldThrow={true} />
        </ErrorBoundary>,
      ),
    ).not.toThrow();
  });

  // @req FR:error-handling/unhandled.fallback
  // @req FR:error-handling/unhandled.output
  it("renders fallback UI when error is caught", () => {
    render(
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.queryByText("ok")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  // @req FR:error-handling/unhandled.fallback
  // @req FR:error-handling/unhandled.fallback.details
  it("renders a Details disclosure that surfaces the inner-error chain and exception", () => {
    render(
      <ErrorBoundary context={context}>
        <NativeBomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    // The disclosure exists and is initially closed; its content includes the
    // wrapper's code line and the stringified thrown Error. An internal error
    // that was never logged names no source, so no `(source: …)` suffix renders.
    const details = screen.getByText("Details");
    expect(details).toBeInTheDocument();
    const pre = screen.getByText(/exception: Error: native error/);
    expect(pre.textContent).toContain("UnhandledError");
    expect(pre.textContent).not.toContain("source:");
  });

  // @req FR:error-handling/unhandled.fallback
  // @req FR:error-handling/unhandled.fallback.details
  it("renders inner-error messages in Details when they differ from the outer message", () => {
    render(
      <ErrorBoundary context={context}>
        <NestedBomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    // The Details disclosure walks the inner-error chain. When an inner error
    // has a message distinct from the outer's, it's included as a sub-line so
    // Upstream diagnostic detail isn't hidden behind the wrapper.
    expect(
      screen.getByText(/UpstreamDenied \(source: Upstream\)/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Upstream said no\./)).toBeInTheDocument();
  });

  // @req FR:error-handling/unhandled.fallback
  // @req FR:error-handling/$app-error
  it("renders correlationId in Details when an error in the chain carries one", () => {
    function CorrelatedBomb(): React.ReactNode {
      const inner = new ExternalError(
        "UpstreamDenied",
        "Upstream said no.",
        "Upstream",
        {
          correlationId: "up-corr-123",
        },
      );
      throw errors.create(
        "WidgetFailed",
        { status: 403 },
        { innerError: inner },
      );
    }
    render(
      <ErrorBoundary context={context}>
        <CorrelatedBomb />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/correlationId: up-corr-123/)).toBeInTheDocument();
  });

  // @req FR:error-handling/unhandled.metadata
  // @req FR:error-handling/unhandled.metadata.passthrough
  it("calls onError with AppError code and message", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary context={context} onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledOnce();
    const reported: AppError = onError.mock.calls[0]![0];
    expect(reported.code).toBe("QueryFailed");
    expect(reported.message).toBe("boom");
  });

  // @req FR:error-handling/unhandled.metadata
  // @req FR:error-handling/unhandled.metadata.wrap
  it("wraps non-AppError in AppError with UnhandledError code before calling onError", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary context={context} onError={onError}>
        <NativeBomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledOnce();
    const reported: AppError = onError.mock.calls[0]![0];
    expect(reported).toBeInstanceOf(AppError);
    expect(reported.code).toBe("UnhandledError");
  });

  // @req FR:error-handling/unhandled.metadata
  // @req FR:error-handling/unhandled.metadata.wrap
  it("wraps non-Error thrown value in AppError and preserves the thrown value on exception", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary context={context} onError={onError}>
        <StringBomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledOnce();
    const reported: AppError = onError.mock.calls[0]![0];
    expect(reported).toBeInstanceOf(AppError);
    expect(reported.code).toBe("UnhandledError");
    // Message comes from the registry; the raw thrown value lives on `exception`.
    expect(reported.message).toBe("Something went wrong.");
    expect(reported.exception).toBe("string error");
  });

  // @req FR:error-handling/unhandled.reset
  it("shows its children on every mount", () => {
    const { unmount } = render(
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    unmount();
    render(
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // @req FR:error-handling/unhandled.log
  // @req FR:error-handling/unhandled.log.owned-logger
  it("logs the caught render error when no onError observer is wired", () => {
    const errs = captureErrors((context) => (
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    ));
    expect(errs).toHaveLength(1);
    expect(errs[0]!.source).toBe("ErrorBoundary");
    expect(errs[0]!.action).toBe("UnhandledCrash");
    expect(errs[0]!.error!.code).toBe("QueryFailed");
  });

  // @req FR:error-handling/unhandled.log
  it("logs the caught render error even when the onError callback succeeds", () => {
    const onError = vi.fn();
    const errs = captureErrors((context) => (
      <ErrorBoundary context={context} onError={onError}>
        <NativeBomb shouldThrow={true} />
      </ErrorBoundary>
    ));
    expect(onError).toHaveBeenCalledOnce();
    expect(errs).toHaveLength(1);
    expect(errs[0]!.action).toBe("UnhandledCrash");
    expect(errs[0]!.error!.code).toBe("UnhandledError");
  });

  /**
   * @req FR:error-handling/unhandled.log
   * @req FR:error-handling/unhandled.boundary
   * @req FR:error-handling/unhandled.log.throwing-observer
   */
  it("logs the render error and a distinct record when the onError callback throws", () => {
    const onError = vi.fn(() => {
      throw new Error("callback failure");
    });
    const errs = captureErrors((context) => (
      <ErrorBoundary context={context} onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    ));
    // The render error is logged on its own; the callback failure adds a second
    // record under its own action so the two are distinguishable in telemetry.
    expect(errs).toHaveLength(2);
    expect(errs.every((r) => r.source === "ErrorBoundary")).toBe(true);
    expect(errs.map((r) => r.action)).toEqual([
      "UnhandledCrash",
      "ReportError",
    ]);
  });

  // @req FR:error-handling/unhandled.log
  it("logs nothing when no error is thrown", () => {
    const errs = captureErrors((context) => (
      <ErrorBoundary context={context}>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>
    ));
    expect(errs).toEqual([]);
  });

  // @req FR:error-handling/$app-error
  it("onError payload contains only AppError fields (no extra data)", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary context={context} onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    const reported: AppError = onError.mock.calls[0]![0];
    const ownKeys = Object.getOwnPropertyNames(reported).filter(
      (k) => k !== "stack",
    );
    expect(ownKeys.sort()).toEqual(
      [
        "code",
        "correlationId",
        "detail",
        "exception",
        "innerError",
        "message",
        "mitigation",
        "name",
        "source",
      ].sort(),
    );
  });

  // @req FR:error-handling/unhandled.log.no-prop
  it("logs through the Context and ignores a logger prop", () => {
    const records: LoggedRecord[] = [];
    const fresh = ErrorTestContexts.create({ records });
    const stray = vi.fn();
    const props = { context: fresh.context, logger: { error: stray } };
    render(
      <ErrorBoundary {...props}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(stray).not.toHaveBeenCalled();
    expect(records.filter((r) => r.level === "error")).toHaveLength(1);
  });

  // @req FR:error-handling/unhandled.metadata.passthrough
  it("passes the same AppError to onError and to the log, never a copy", () => {
    const onError = vi.fn();
    const errs = captureErrors((fresh) => (
      <ErrorBoundary context={fresh} onError={onError}>
        <NativeBomb shouldThrow={true} />
      </ErrorBoundary>
    ));
    expect(errs[0]!.error).toBe(onError.mock.calls[0]![0]);
  });
});

describe("ErrorBoundary package wiring", () => {
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
  );

  // @req FR:error-handling/unhandled.peer
  it("declares React as an optional peer dependency", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(root, "package.json"), "utf8"),
    );
    expect(pkg.peerDependencies.react).toBeDefined();
    expect(pkg.peerDependenciesMeta.react.optional).toBe(true);
  });

  // @req FR:error-handling/unhandled.root
  it("keeps React out of the root export", () => {
    const files = fs.readdirSync(path.join(root, "src"), {
      recursive: true,
    }) as string[];
    const rootGraph = files
      .filter(
        (f) =>
          /\.tsx?$/.test(f) &&
          !/\.test\.tsx?$/.test(f) &&
          !f.startsWith("test"),
      )
      .filter((f) => !f.includes("error-boundary"))
      .map((f) => fs.readFileSync(path.join(root, "src", f), "utf8"));
    for (const source of rootGraph) {
      expect(source).not.toMatch(/from\s+['"]react['"]/);
    }
    const index = fs.readFileSync(path.join(root, "src", "index.ts"), "utf8");
    expect(index).not.toMatch(/error-boundary/);
  });
});
