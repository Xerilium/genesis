import { useEffect, useRef, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { Button } from "./Button";
import { DismissIcon, StatusIcon } from "./icons";
import { cx } from "./cx";

export type ToastStatus = "neutral" | "success" | "info" | "warning" | "danger";

// @req FR:component-toast/props.set
export interface ToastProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  status?: ToastStatus;
  title: ReactNode;
  /** Supporting text. */
  children?: ReactNode;
  /** Action buttons. */
  actions?: ReactNode;
  /** Shows a dismiss button and runs when dismissed or when `duration` ends. */
  onDismiss?: () => void;
  /** Auto-dismiss after this many ms. Pauses on hover and keyboard focus. */
  duration?: number;
  /** Accessible name of the dismiss button. Default "Close notification". */
  dismissLabel?: string;
}

// @req FR:sdk-react/shared.passthrough
// @req FR:component-toast/props.@component
// @req FR:component-toast/access.role
// @req FR:component-toast/access.pause
/** A single notification. Placement and stacking belong to the app. */
export function Toast({
  status = "neutral",
  title,
  children,
  actions,
  onDismiss,
  duration,
  dismissLabel = "Close notification",
  className,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...rest
}: ToastProps) {
  const [paused, setPaused] = useState(false);
  const cb = useRef(onDismiss);
  cb.current = onDismiss;
  useEffect(() => {
    if (!duration || paused) return;
    const t = setTimeout(() => cb.current?.(), duration);
    return () => clearTimeout(t);
  }, [duration, paused]);

  return (
    <div
      {...rest}
      role={status === "danger" ? "alert" : "status"}
      className={cx(
        "gen-toast",
        status !== "neutral" && `gen-toast--${status}`,
        className,
      )}
      onMouseEnter={(e) => {
        setPaused(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setPaused(false);
        onMouseLeave?.(e);
      }}
      onFocus={(e) => {
        setPaused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setPaused(false);
        onBlur?.(e);
      }}
    >
      <span className="gen-toast__icon" aria-hidden="true">
        <StatusIcon status={status} />
      </span>
      <div>
        <p className="gen-toast__title">{title}</p>
        {children && <p className="gen-toast__text">{children}</p>}
        {actions && <div className="gen-toast__actions">{actions}</div>}
      </div>
      {onDismiss && (
        <Button
          presentation="icon"
          importance="tertiary"
          size="small"
          icon={<DismissIcon />}
          aria-label={dismissLabel}
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
