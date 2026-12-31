import type { HTMLAttributes, ReactNode } from "react";
import { RowCheckIcon } from "./icons";
import { cx } from "./cx";

export type ListProps = HTMLAttributes<HTMLUListElement>;

// @req FR:component-list/props.@component
export function List({ className, ...rest }: ListProps) {
  return <ul {...rest} className={cx("gen-list", className)} />;
}

// @req FR:component-list/props.set
export interface ListRowProps
  extends Omit<
    HTMLAttributes<HTMLLIElement>,
    "title" | "onClick" | "children"
  > {
  /** Row title. A link when `href` is set, a button when `onClick` is set. */
  title: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Secondary line, such as ids and times. */
  meta?: ReactNode;
  /** Trailing status and actions. */
  trailing?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  /** Contextual intelligence perimeter. */
  intelligence?: "none" | "contextual";
  /**
   * `loading` shows skeletons; `error` marks a failed row.
   * @req FR:component-list/props.state
   */
  state?: "default" | "loading" | "error";
  /** Text spoken for a selected row. Default "selected". */
  selectedLabel?: string;
  /** Text spoken for a loading row. Default "Loading". */
  loadingLabel?: string;
  /** Leading glyph for an error row. */
  leading?: ReactNode;
}

// @req FR:sdk-react/shared.strings
// @req FR:component-list/props.@component
// @req FR:component-list/props.element
// @req FR:component-list/access.row
/** One list item (`li`); place inside a List. */
export function ListRow({
  title,
  href,
  onClick,
  meta,
  trailing,
  selected,
  disabled,
  intelligence = "none",
  state = "default",
  selectedLabel = "selected",
  loadingLabel = "Loading",
  leading,
  className,
  ...rest
}: ListRowProps) {
  const cls = cx(
    "gen-row",
    selected && "is-selected",
    disabled && "is-disabled",
    intelligence === "contextual" && "gen-row--ai",
    state === "error" && "gen-row--error",
    state === "loading" && "gen-row--loading",
    className,
  );

  if (state === "loading") {
    return (
      <li {...rest}>
        <div className={cls} aria-busy="true">
          <span className="gen-row__check" />
          <div className="gen-row__main">
            <span className="gen-skeleton" />
            <span className="gen-skeleton" />
          </div>
          <span className="gen-sr">{loadingLabel}</span>
        </div>
      </li>
    );
  }

  const content = (
    <>
      {title}
      {selected && <span className="gen-sr">, {selectedLabel}</span>}
    </>
  );
  let titleEl: ReactNode;
  if (disabled || (!href && !onClick)) {
    titleEl = <span className="gen-row__title">{title}</span>;
  } else if (href) {
    titleEl = (
      <a
        className="gen-row__title gen-focusable"
        href={href}
        aria-current={selected ? "true" : undefined}
        onClick={onClick}
      >
        {content}
      </a>
    );
  } else {
    titleEl = (
      <button
        type="button"
        className="gen-row__title gen-focusable"
        aria-pressed={selected ?? undefined}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return (
    <li {...rest}>
      <div className={cls}>
        <span className="gen-row__check" aria-hidden="true">
          {state === "error" ? leading : selected ? <RowCheckIcon /> : null}
        </span>
        <div className="gen-row__main">
          {titleEl}
          {meta && <span className="gen-row__meta">{meta}</span>}
        </div>
        {trailing && <div className="gen-row__trail">{trailing}</div>}
      </div>
    </li>
  );
}
