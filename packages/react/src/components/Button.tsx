import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export type ButtonImportance = "primary" | "secondary" | "tertiary";
export type ButtonIntent = "default" | "danger";
export type ButtonIntelligence = "none" | "contextual" | "hero";
export type ButtonSize = "small" | "medium" | "large" | "hero";

interface ButtonCommon
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  /** Visual weight. Default `secondary`. */
  importance?: ButtonImportance;
  /** `danger` marks a destructive action. Default `default`. */
  intent?: ButtonIntent;
  /** Intelligence treatment. Tertiary actions ignore it at rest. Default `none`. */
  intelligence?: ButtonIntelligence;
  /** Control height: small 32, medium 40, large 48, hero 56. Default `medium`. */
  size?: ButtonSize;
  /** Stays focusable; ignores activation. */
  disabled?: boolean;
  /** Work in progress. Shows a spinner, ignores activation. */
  busy?: boolean;
}

export interface LabeledButtonProps extends ButtonCommon {
  presentation?: "default";
  /** Icon before the label. */
  icon?: ReactNode;
  /** Icon after the label. */
  iconEnd?: ReactNode;
}

export interface IconButtonProps
  extends Omit<ButtonCommon, "children" | "aria-label"> {
  presentation: "icon";
  icon: ReactNode;
  /** Accessible name; required because there is no visible label. */
  "aria-label": string;
  children?: never;
}

export type ButtonProps = LabeledButtonProps | IconButtonProps;

const SIZE_CLASS: Record<ButtonSize, string | undefined> = {
  small: "gen-btn--compact",
  medium: undefined,
  large: "gen-btn--lg",
  hero: "gen-btn--xl",
};

// @req FR:sdk-react/shared.classes
// @req FR:sdk-css/stable.classes
/** Class names for a button; shared with SplitButton. */
export function buttonClasses(
  p: Pick<
    ButtonCommon,
    "importance" | "intent" | "intelligence" | "size" | "busy" | "className"
  > & { icon?: boolean },
): string {
  const { importance = "secondary", intent = "default" } = p;
  const intelligence = p.intelligence ?? "none";
  return cx(
    "gen-btn",
    "gen-focusable",
    importance === "primary" && "gen-btn--primary",
    importance === "tertiary" && "gen-btn--subtle",
    intent === "danger" && "gen-btn--danger",
    intelligence === "contextual" && "gen-btn--ctx",
    intelligence === "hero" && "gen-btn--hero",
    intelligence !== "none" && p.busy && "gen-btn--flux",
    SIZE_CLASS[p.size ?? "medium"],
    p.icon && "gen-btn--icon",
    p.className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(props, ref) {
    const {
      importance,
      intent,
      intelligence,
      size,
      disabled,
      busy,
      presentation,
      icon,
      iconEnd,
      className,
      onClick,
      children,
      ...rest
    } = props as Omit<LabeledButtonProps, "presentation"> & {
      presentation?: string;
    };
    const iconOnly = presentation === "icon";
    const inactive = disabled || busy;
    return (
      <button
        type="button"
        {...rest}
        ref={ref}
        className={buttonClasses({
          importance,
          intent,
          intelligence,
          size,
          busy,
          className,
          icon: iconOnly,
        })}
        aria-disabled={disabled ? true : undefined}
        aria-busy={busy ? true : undefined}
        onClick={inactive ? (e) => e.preventDefault() : onClick}
      >
        {intelligence === "hero" && (
          <span className="gen-btn__glow" aria-hidden="true">
            <i />
          </span>
        )}
        {icon}
        {iconOnly ? null : <span className="gen-btn__label">{children}</span>}
        {iconEnd}
        {busy && <span className="gen-spinner gen-spinner--over" aria-hidden />}
      </button>
    );
  },
);
