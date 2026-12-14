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
  /**
   * Meaning of the flag. `intelligence` marks provenance, not status.
   * @req FR:component-flag/props.status
   */
  status?: FlagStatus;
  /** @req FR:component-flag/props.size */
  size?: "default" | "compact";
  /**
   * `quiet` drops the background and keeps the icon and label.
   * @req FR:component-flag/props.emphasis
   */
  emphasis?: "default" | "quiet";
  /**
   * Replaces the icon of the status.
   * @req FR:component-flag/props.icon
   */
  icon?: ReactNode;
  /** Text label. Required: color and icon alone carry no meaning. */
  children: ReactNode;
}

/**
 * Non-interactive status marker with an icon and a text label.
 * @req FR:component-flag/props.@component
 * @req FR:component-flag/props.passthrough
 * @req FR:component-flag/access.label
 * @req FR:component-flag/access.static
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
        // @req FR:component-flag/props.emphasis.edge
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
