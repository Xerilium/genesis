import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "./Button";
import { DismissIcon, StatusIcon } from "./icons";
import { cx } from "./cx";

export type ToastStatus = "neutral" | "success" | "info" | "warning" | "danger";

export interface ToastProps {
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
  className?: string;
}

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
      role={status === "danger" ? "alert" : "status"}
      className={cx(
        "gen-toast",
        status !== "neutral" && `gen-toast--${status}`,
        className,
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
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
