import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AppError, ExternalError, configureErrors } from "../src/index.js";
import { makeCatalog, makeLogger } from "./test-helpers.js";
import { ErrorBoundary } from "../src/react/index.js";

function Bomb({ error }: { error?: unknown }): never | React.ReactElement {
  if (error !== undefined) throw error;
  return <div>ok</div>;
}

// React logs each caught render error to the console; keep test output clean.
function quiet() {
  vi.spyOn(console, "error").mockImplementation(() => {});
}

afterEach(() => {
  cleanup();
  configureErrors();
  vi.restoreAllMocks();
});

describe("ErrorBoundary", () => {
  // @req FR:error-handling/unhandled.input
  // @req FR:error-handling/unhandled.@react
  it("renders children when nothing throws", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeTruthy();
    expect(onError).not.toHaveBeenCalled();
  });

  // @req FR:error-handling/unhandled.boundary
  // @req FR:error-handling/unhandled.fallback
  it("catches an error thrown in the subtree and renders a fallback", () => {
    quiet();
    render(
      <ErrorBoundary>
        <Bomb error={new ExternalError("QueryFailed", "boom", "test")} />
      </ErrorBoundary>,
    );
    expect(screen.queryByText("ok")).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  // @req FR:error-handling/unhandled.metadata
  // @req FR:error-handling/unhandled.metadata.passthrough
  it("passes an AppError to onError unchanged", () => {
    quiet();
    const thrown = new ExternalError("QueryFailed", "boom", "test");
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Bomb error={thrown} />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]).toBe(thrown);
  });

  // @req FR:error-handling/unhandled.metadata.wrap
  it.each([
    ["an Error", new Error("native")],
    ["a string", "string error"],
  ])("wraps %s as ErrorUnhandled with the value as exception", (_, thrown) => {
    quiet();
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Bomb error={thrown} />
      </ErrorBoundary>,
    );
    const error = onError.mock.calls[0]?.[0] as AppError;
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe("ErrorUnhandled");
    expect(error.exception).toBe(thrown);
  });

  // @req FR:error-handling/unhandled.log
  // @req FR:error-handling/unhandled.log.configured-logger
  it("logs before it calls onError, with or without onError", () => {
    quiet();
    const logger = makeLogger();
    const order: string[] = [];
    logger.error.mockImplementation(() => order.push("log"));
    configureErrors({ logger });
    render(
      <ErrorBoundary>
        <Bomb error={new Error("a")} />
      </ErrorBoundary>,
    );
    expect(logger.error).toHaveBeenCalledWith(
      "UnhandledCrash",
      expect.any(AppError),
    );
    render(
      <ErrorBoundary onError={() => order.push("observer")}>
        <Bomb error={new Error("b")} />
      </ErrorBoundary>,
    );
    expect(order).toEqual(["log", "log", "observer"]);
  });

  // @req FR:error-handling/unhandled.log.throwing-observer
  it("logs a second record under a different action when onError throws", () => {
    quiet();
    const logger = makeLogger();
    configureErrors({ logger });
    render(
      <ErrorBoundary
        onError={() => {
          throw new Error("observer broke");
        }}
      >
        <Bomb error={new Error("a")} />
      </ErrorBoundary>,
    );
    const actions = logger.error.mock.calls.map((c) => c[0]);
    expect(actions).toEqual(["UnhandledCrash", "ReportError"]);
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  // @req FR:error-handling/unhandled.log.owned-logger
  it("uses no logger prop", () => {
    quiet();
    const logger = makeLogger();
    configureErrors({ logger });
    render(
      // @ts-expect-error The boundary has no `logger` prop.
      <ErrorBoundary logger={{}}>
        <Bomb error={new Error("x")} />
      </ErrorBoundary>,
    );
    expect(logger.error).toHaveBeenCalled();
  });

  // @req FR:error-handling/unhandled.fallback.default
  // @req FR:error-handling/unhandled.fallback.class
  it("renders the code, message, and next step in an alert with the gen class", () => {
    quiet();
    render(
      <ErrorBoundary>
        <Bomb error={new Error("x")} />
      </ErrorBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert.className).toBe("gen-error-boundary");
    expect(alert.textContent).toContain("ErrorUnhandled");
    expect(alert.textContent).toContain("Something went wrong.");
    expect(alert.textContent).toContain("Reload the page");
  });

  // @req FR:error-handling/unhandled.fallback.details
  // @req FR:error-handling/unhandled.fallback.detail-text
  it("shows source, correlation ID, inner errors, detail, and exception in details", () => {
    quiet();
    configureErrors({
      catalog: makeCatalog({ SampleFailed: "Request failed." }),
    });
    const inner = new ExternalError(
      "AuthDenied",
      "Access denied.",
      "identity",
      {
        correlationId: "corr-1",
        detail: "raw external text",
      },
    );
    const outer = AppError.create("SampleFailed", {
      innerError: inner,
      source: "client",
      exception: new TypeError("bad"),
    });
    render(
      <ErrorBoundary>
        <Bomb error={outer} />
      </ErrorBoundary>,
    );
    const text =
      screen.getByRole("alert").querySelector("pre")?.textContent ?? "";
    expect(text).toContain("SampleFailed (source: client)");
    expect(text).toContain("AuthDenied (source: identity)");
    expect(text).toContain("correlationId: corr-1");
    expect(text).toContain("Access denied.");
    expect(text).toContain("raw external text");
    expect(text).toContain("exception: TypeError: bad");
  });

  // @req FR:error-handling/unhandled.fallback.details
  it("shows a non-Error exception as a string", () => {
    quiet();
    render(
      <ErrorBoundary>
        <Bomb error="plain" />
      </ErrorBoundary>,
    );
    expect(
      screen.getByRole("alert").querySelector("pre")?.textContent,
    ).toContain("exception: plain");
  });

  // @req FR:error-handling/unhandled.fallback.custom
  it("renders the fallback result in place of the default alert", () => {
    quiet();
    render(
      <ErrorBoundary fallback={(e) => <p>custom {e.code}</p>}>
        <Bomb error={new ExternalError("X1", "m", "s")} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("custom X1")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  // @req FR:error-handling/unhandled.reset
  it("starts each new instance with no prior error", () => {
    quiet();
    const first = render(
      <ErrorBoundary>
        <Bomb error={new Error("x")} />
      </ErrorBoundary>,
    );
    first.unmount();
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("ok")).toBeTruthy();
  });
});
