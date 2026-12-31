import type { SVGProps } from "react";

export interface IconProps
  extends Omit<SVGProps<SVGSVGElement>, "children" | "path"> {
  /**
   * SVG path data (`d` attribute) drawn on a `size` by `size` grid.
   * @req FR:component-icon/props.set
   */
  path: string;
  /**
   * Grid and rendered size in px. Default 16.
   * @req FR:component-icon/props.set
   */
  size?: 16 | 20 | 24;
}

/** Decorative icon that follows the current text color. Pass `aria-label` to name it. */
// @req FR:component-icon/props.@component
// @req FR:component-icon/access.decorative
export function Icon({ path, size = 16, className, ...rest }: IconProps) {
  const named = rest["aria-label"] !== undefined;
  return (
    <svg
      className={className ? `gen-icon ${className}` : "gen-icon"}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="currentColor"
      focusable="false"
      aria-hidden={named ? undefined : true}
      role={named ? "img" : undefined}
      {...rest}
    >
      <path d={path} />
    </svg>
  );
}
