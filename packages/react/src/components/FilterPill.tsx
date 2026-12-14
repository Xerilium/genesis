import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { DismissIcon } from "./icons";
import { cx } from "./cx";

export interface ToggleFilterPillProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  /** Toggle state. */
  pressed?: boolean;
  /** Optional count after the label. */
  count?: ReactNode;
  disabled?: boolean;
  /** Not set on a toggle pill. */
  onRemove?: undefined;
}

export interface AppliedFilterPillProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Filter name, shown before the value. */
  field: string;
  /** Filter value. */
  children: ReactNode;
  /** Removes the filter. Presence selects the applied form. */
  onRemove: () => void;
  /** Opens the filter editor. */
  onEdit?: () => void;
  editLabel?: string;
  removeLabel?: string;
}

// @req FR:component-pill/props.set
export type FilterPillProps = ToggleFilterPillProps | AppliedFilterPillProps;

/** Toggle pill (aria-pressed), or applied pill with edit and remove actions. */
// @req FR:component-pill/props.@component
// @req FR:component-pill/access.pressed
// @req FR:component-pill/access.names
export function FilterPill(props: FilterPillProps) {
  if (props.onRemove) {
    const {
      field,
      children,
      onRemove,
      onEdit,
      editLabel,
      removeLabel,
      className,
      ...attrs
    } = props as AppliedFilterPillProps;
    const value = typeof children === "string" ? children : "";
    return (
      <span
        {...attrs}
        className={cx("gen-pill", "gen-pill--applied", className)}
      >
        <button
          type="button"
          className="gen-pill__edit gen-focusable"
          aria-label={editLabel ?? `Edit filter ${field}: ${value}`}
          onClick={onEdit}
        >
          <span className="gen-pill__field">{field}:</span>
          <span>{children}</span>
        </button>
        <button
          type="button"
          className="gen-pill__close gen-focusable"
          aria-label={removeLabel ?? `Remove filter ${field}`}
          onClick={onRemove}
        >
          <DismissIcon />
        </button>
      </span>
    );
  }
  const { pressed, count, disabled, className, children, onClick, ...rest } =
    props as ToggleFilterPillProps;
  return (
    <button
      type="button"
      {...rest}
      className={cx("gen-pill", "gen-focusable", className)}
      aria-pressed={pressed ?? false}
      aria-disabled={disabled ? true : undefined}
      onClick={disabled ? (e) => e.preventDefault() : onClick}
    >
      {children}
      {count !== undefined && <span className="gen-pill__count">{count}</span>}
    </button>
  );
}
