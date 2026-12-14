import { createElement } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { AlertIcon } from "./icons";
import { cx } from "./cx";

export interface HeadCrumb {
  label: ReactNode;
  /** Omit on the last item: it names the current page. */
  href?: string;
}

export interface HeadProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title: ReactNode;
  /** Heading level of the title. Default 1 for a page head, 2 for a section head. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** @req FR:component-head/props.variant */
  variant?: "page" | "section";
  /**
   * Trail of locations. The last item is the current page.
   * @req FR:component-head/props.breadcrumb
   */
  breadcrumb?: HeadCrumb[];
  /** Page-level actions, such as Button elements. */
  actions?: ReactNode;
  description?: ReactNode;
  /** Ids, status flags, and times. */
  meta?: ReactNode;
  /**
   * `contextual` adds a restrained wash for intelligence-authored content.
   * @req FR:component-head/props.intelligence
   */
  intelligence?: "none" | "contextual";
  /**
   * `loading` shows skeletons; `error` shows `error` beside the title.
   * @req FR:component-head/props.state
   */
  state?: "default" | "loading" | "error";
  /** Message announced when `state` is `error`. */
  error?: ReactNode;
  /** Text spoken while loading. Default "Loading". */
  loadingLabel?: string;
  /** Accessible name of the breadcrumb navigation. Default "Breadcrumb". */
  breadcrumbLabel?: string;
}

/**
 * Page or section head: breadcrumb, title, actions, description, and metadata.
 * @req FR:component-head/props.@component
 * @req FR:component-head/props.set
 * @req FR:component-head/props.passthrough
 * @req FR:component-head/props.level
 * @req FR:component-head/props.level.default
 * @req FR:component-head/props.breadcrumb
 * @req FR:component-head/access.breadcrumb
 * @req FR:component-head/access.current
 * @req FR:component-head/access.busy
 * @req FR:component-head/access.busy.label
 * @req FR:component-head/access.error
 */
export function Head({
  title,
  level,
  variant = "page",
  breadcrumb,
  actions,
  description,
  meta,
  intelligence = "none",
  state = "default",
  error,
  loadingLabel = "Loading",
  breadcrumbLabel = "Breadcrumb",
  className,
  ...rest
}: HeadProps) {
  const section = variant === "section";
  const cls = cx(
    "gen-head",
    section && "gen-head--section",
    intelligence === "contextual" && "gen-head--wash",
    state === "error" && "gen-head--error",
    className,
  );

  if (state === "loading") {
    return (
      <header {...rest} className={cls} aria-busy="true">
        <span className="gen-skeleton gen-head__skeleton--eyebrow" />
        <span className="gen-skeleton gen-head__skeleton--title" />
        <span className="gen-skeleton gen-head__skeleton--text" />
        {createElement(
          `h${level ?? (section ? 2 : 1)}`,
          { className: "gen-sr" },
          loadingLabel,
        )}
      </header>
    );
  }

  const heading = createElement(
    `h${level ?? (section ? 2 : 1)}`,
    { className: "gen-head__title" },
    title,
  );

  return (
    <header {...rest} className={cls}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label={breadcrumbLabel}>
          <ol className="gen-head__crumbs">
            {breadcrumb.map((c, i) => {
              const last = i === breadcrumb.length - 1;
              return (
                <li key={i} aria-current={last ? "page" : undefined}>
                  {!last && c.href ? (
                    <a className="gen-focusable" href={c.href}>
                      {c.label}
                    </a>
                  ) : (
                    c.label
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="gen-head__row">
        {heading}
        {actions && <div className="gen-head__actions">{actions}</div>}
      </div>
      {state === "error" && error && (
        <div className="gen-alert" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}
      {description && <p className="gen-head__desc">{description}</p>}
      {meta && <div className="gen-head__meta">{meta}</div>}
    </header>
  );
}
