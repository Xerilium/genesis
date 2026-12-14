import React from "react";
import type { Context } from "../context/context.js";
import { ErrorSlots } from "../error-registry/error-slots.js";
import { AppError } from "./app-error.js";

interface Props {
  /** The Context that holds the error registry. The boundary logs through it. */
  context: Context;
  children: React.ReactNode;
  onError?: (error: AppError) => void;
}

interface State {
  caught: boolean;
  thrown: unknown;
}

/**
 * @req FR:error-handling/unhandled.@error-boundary
 * @req FR:error-handling/unhandled.boundary
 * @req FR:error-handling/unhandled.fallback
 * @req FR:error-handling/unhandled.reset
 * @req FR:error-handling/unhandled.input
 * @req FR:error-handling/unhandled.metadata
 * @req FR:error-handling/unhandled.metadata.wrap
 * @req FR:error-handling/unhandled.metadata.passthrough
 * @req FR:error-handling/unhandled.log
 * @req FR:error-handling/unhandled.log.owned-logger
 * @req FR:error-handling/unhandled.log.no-prop
 * @req FR:error-handling/unhandled.log.throwing-observer
 * @req FR:error-handling/unhandled.fallback.details
 * @req FR:error-handling/unhandled.peer
 * @req FR:error-handling/unhandled.root
 * @req FR:error-handling/unhandled.output
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { caught: false, thrown: undefined };

  /** The `AppError` for the last thrown value; built once per value. */
  #wrapped: { thrown: unknown; error: AppError } | undefined;

  static getDerivedStateFromError(thrown: unknown): State {
    return { caught: true, thrown };
  }

  componentDidCatch(thrown: unknown): void {
    const error = this.#toAppError(thrown);
    const logger = this.#errors().logger("ErrorBoundary");
    logger.error("UnhandledCrash", error);
    try {
      this.props.onError?.(error);
    } catch (callbackError) {
      /**
       * Source: the host-supplied `onError` observer.
       * Reason: an observer that throws must not escape the boundary — that
       *   would leave the tree with no fallback UI and re-enter React's error
       *   path from `componentDidCatch`. The crash itself is already logged
       *   above, so this is a second, distinct failure.
       * Action: emit it under its own action (`ReportError`) so a broken
       *   observer is distinguishable from the render error it failed to
       *   report, then continue rendering the fallback.
       */
      logger.error(
        "ReportError",
        this.#errors().create("UnhandledError", { exception: callbackError }),
      );
    }
  }

  render() {
    if (this.state.caught) {
      const error = this.#toAppError(this.state.thrown);
      const details = formatErrorDetails(error);
      return (
        <div role="alert">
          <strong>{error.code}</strong>: {error.message}
          {details && (
            <details>
              <summary>Details</summary>
              <pre>{details}</pre>
            </details>
          )}
        </div>
      );
    }
    return this.props.children;
  }

  #errors() {
    return this.props.context.get(ErrorSlots.registry);
  }

  #toAppError(thrown: unknown): AppError {
    const cached = this.#wrapped;
    if (cached && cached.thrown === thrown) return cached.error;
    const error =
      thrown instanceof AppError
        ? thrown
        : this.#errors().create("UnhandledError", { exception: thrown });
    this.#wrapped = { thrown, error };
    return error;
  }
}

/**
 * Build the diagnostic body for the Details disclosure. Walks the inner-error
 * chain so external codes, correlation IDs, and the original thrown value all
 * surface to a user willing to click "Details" — without exposing internal
 * implementation concepts in the leading message.
 */
function formatErrorDetails(error: AppError): string {
  const lines: string[] = [];
  let current: AppError | undefined = error;
  let depth = 0;
  while (current) {
    const indent = "  ".repeat(depth);
    const sourceSuffix =
      current.source !== undefined ? ` (source: ${current.source})` : "";
    lines.push(`${indent}${current.code}${sourceSuffix}`);
    if (current.correlationId) {
      lines.push(`${indent}  correlationId: ${current.correlationId}`);
    }
    if (current.message && current.message !== error.message) {
      lines.push(`${indent}  ${current.message}`);
    }
    current = current.innerError;
    depth += 1;
  }
  if (error.exception !== undefined) {
    const stringified =
      error.exception instanceof Error
        ? `${error.exception.name}: ${error.exception.message}`
        : String(error.exception);
    lines.push(`exception: ${stringified}`);
  }
  return lines.join("\n");
}
