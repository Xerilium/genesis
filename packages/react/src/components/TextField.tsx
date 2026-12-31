import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  /**
   * Validation state. `error` sets aria-invalid.
   * @req FR:component-field/props.state
   */
  state?: "default" | "warning" | "error";
  /**
   * Data text: Geist Mono.
   * @req FR:component-field/props.mono
   */
  mono?: boolean;
  /**
   * Contextual intelligence perimeter.
   * @req FR:component-field/props.intelligence
   */
  intelligence?: "none" | "contextual";
}

/** Bare input. Name it with a label or `aria-label`. */
// @req FR:component-field/props.@component
// @req FR:component-field/props.ref
// @req FR:component-field/access.error
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { state = "default", mono, intelligence = "none", className, ...rest },
  ref,
) {
  return (
    <input
      {...rest}
      ref={ref}
      aria-invalid={state === "error" ? true : rest["aria-invalid"]}
      data-state={state === "warning" ? "warning" : undefined}
      className={cx(
        "gen-input",
        mono && "gen-input--mono",
        intelligence === "contextual" && "gen-input--ctx",
        className,
      )}
    />
  );
});

export interface TextFieldProps extends InputProps {
  // @req FR:component-field/props.label
  label: ReactNode;
  /**
   * Help or validation message, linked with aria-describedby.
   * @req FR:component-field/props.label
   */
  help?: ReactNode;
}

/** Label, input, and help text wired together. */
// @req FR:component-field/props.@component
// @req FR:component-field/props.ref
// @req FR:component-field/access.label
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField({ label, help, id, ...rest }, ref) {
    const auto = useId();
    const inputId = id ?? auto;
    const helpId = `${inputId}-help`;
    return (
      <div className="gen-field">
        <label className="gen-field__label" htmlFor={inputId}>
          {label}
        </label>
        <Input
          {...rest}
          ref={ref}
          id={inputId}
          aria-describedby={help ? helpId : rest["aria-describedby"]}
        />
        {help && (
          <span className="gen-field__help" id={helpId}>
            {help}
          </span>
        )}
      </div>
    );
  },
);
