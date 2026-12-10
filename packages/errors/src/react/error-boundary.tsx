import { Component, type ErrorInfo, type ReactNode } from "react";
import { AppError } from "../app-error.js";
import { getLogger } from "../runtime.js";

export interface ErrorBoundaryProps {
  children?: ReactNode;
  /** Called with the `AppError` that the boundary caught. */
  onError?: (error: AppError) => void;
  /** Renders the view for a caught error. */
  fallback?: (error: AppError) => ReactNode;
}

interface State {
  error: AppError | null;
}

function toAppError(thrown: unknown): AppError {
  return thrown instanceof AppError
    ? thrown
    : AppError.create("ErrorUnhandled", { exception: thrown });
}

/**
 * @req FR:error-handling/unhandled.@react
 * @req FR:error-handling/unhandled.input
 * @req FR:error-handling/unhandled.boundary
 * @req FR:error-handling/unhandled.log.owned-logger
 * @req FR:error-handling/unhandled.reset
 * @req FR:error-handling/unhandled.peer
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(thrown: unknown): State {
    return { error: toAppError(thrown) };
  }

  // @req FR:error-handling/unhandled.metadata
  // @req FR:error-handling/unhandled.metadata.wrap
  // @req FR:error-handling/unhandled.metadata.passthrough
  // @req FR:error-handling/unhandled.log
  // @req FR:error-handling/unhandled.log.configured-logger
  override componentDidCatch(thrown: unknown, _info: ErrorInfo): void {
    const error = this.state.error ?? toAppError(thrown);
    const logger = getLogger();
    logger.error("UnhandledCrash", error);
    try {
      this.props.onError?.(error);
    } catch (observerError) {
      // @req FR:error-handling/unhandled.log.throwing-observer
      logger.error(
        "ReportError",
        AppError.create("ErrorUnhandled", { exception: observerError }),
      );
    }
  }

  /** @req FR:error-handling/unhandled.fallback */
  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    // @req FR:error-handling/unhandled.fallback.custom
    if (this.props.fallback) return this.props.fallback(error);
    return <DefaultFallback error={error} />;
  }
}

/**
 * @req FR:error-handling/unhandled.fallback.default
 * @req FR:error-handling/unhandled.fallback.class
 */
function DefaultFallback({ error }: { error: AppError }) {
  const details = formatDetails(error);
  return (
    <div role="alert" className="gen-error-boundary">
      <strong>{error.code}</strong>: {error.message}
      {error.mitigation && (
        <div
          className="gen-error-boundary-next"
          style={{ whiteSpace: "pre-line" }}
        >
          {error.mitigation}
        </div>
      )}
      {details && (
        <details>
          <summary>Details</summary>
          <pre>{details}</pre>
        </details>
      )}
    </div>
  );
}

/**
 * Walks the inner-error chain so a reader sees every source, correlation ID, and
 * the original value.
 *
 * @req FR:error-handling/unhandled.fallback.details
 * @req FR:error-handling/unhandled.fallback.detail-text
 */
function formatDetails(error: AppError): string {
  const lines: string[] = [];
  let current: AppError | undefined = error;
  for (let depth = 0; current; depth += 1, current = current.innerError) {
    const indent = "  ".repeat(depth);
    const source =
      current.source === undefined ? "" : ` (source: ${current.source})`;
    lines.push(`${indent}${current.code}${source}`);
    if (current.correlationId)
      lines.push(`${indent}  correlationId: ${current.correlationId}`);
    if (current !== error) lines.push(`${indent}  ${current.message}`);
    if (current.detail) lines.push(`${indent}  ${current.detail}`);
  }
  if (error.exception !== undefined) {
    const { exception } = error;
    lines.push(
      `exception: ${exception instanceof Error ? `${exception.name}: ${exception.message}` : String(exception)}`,
    );
  }
  return lines.join("\n");
}
