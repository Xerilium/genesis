import type { HTMLAttributes, ReactNode } from "react";
import { FlagIcon } from "./icons";
import { cx } from "./cx";

export type FlagStatus =
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "intelligence";

export interface FlagProps extends HTMLAttributes<HTMLSpanElement> {
  /** Meaning of the flag. `intelligence` marks provenance, not status. */
  status?: FlagStatus;
  size?: "default" | "compact";
  /** `quiet` drops the background and keeps the icon and label. */
  emphasis?: "default" | "quiet";
  /** Replaces the icon of the status. */
  icon?: ReactNode;
  /** Text label. Required: color and icon alone carry no meaning. */
  children: ReactNode;
}

/**
 * Non-interactive status marker with an icon and a text label.
 * @req FR:react/components.flag
 * @req FR:react/access.flag
 */
export function Flag({
  status = "neutral",
  size = "default",
  emphasis = "default",
  icon,
  children,
  className,
  ...rest
}: FlagProps) {
  return (
    <span
      {...rest}
      className={cx(
        "gen-flag",
        status !== "neutral" &&
          `gen-flag--${status === "intelligence" ? "ai" : status}`,
        size === "compact" && "gen-flag--compact",
        // Intelligence provenance always keeps its edge.
        emphasis === "quiet" && status !== "intelligence" && "gen-flag--quiet",
        className,
      )}
    >
      {icon ?? <FlagIcon status={status} />}
      <span className="gen-flag__label">{children}</span>
    </span>
  );
}
