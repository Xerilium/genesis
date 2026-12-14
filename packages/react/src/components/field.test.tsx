import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input, TextField } from "../index";

describe("Input and TextField", () => {
  // @req FR:component-field/props.@component
  it("exports Input and TextField", () => {
    render(<TextField label="Name" />);
    expect(screen.getByLabelText("Name")).toHaveClass("gen-input");
    render(<Input aria-label="Bare" />);
    expect(screen.getByLabelText("Bare")).toHaveClass("gen-input");
  });

  // @req FR:component-field/props.state
  it("accepts state as default, warning, or error", () => {
    render(
      <>
        <Input aria-label="d" />
        <Input aria-label="w" state="warning" />
        <Input aria-label="e" state="error" />
      </>,
    );
    expect(screen.getByLabelText("d")).not.toHaveAttribute("data-state");
    expect(screen.getByLabelText("w")).toHaveAttribute("data-state", "warning");
    expect(screen.getByLabelText("e")).toHaveAttribute("aria-invalid", "true");
  });

  // @req FR:component-field/props.mono
  it("shows data text in the mono font", () => {
    render(<Input aria-label="Id" mono />);
    expect(screen.getByLabelText("Id")).toHaveClass("gen-input--mono");
  });

  // @req FR:component-field/props.intelligence
  it("accepts contextual intelligence", () => {
    render(<Input aria-label="Ai" intelligence="contextual" />);
    expect(screen.getByLabelText("Ai")).toHaveClass("gen-input--ctx");
  });

  // @req FR:component-field/props.label
  it("accepts label and help on TextField", () => {
    render(<TextField label="Name" help="Required" />);
    expect(screen.getByText("Name")).toHaveClass("gen-field__label");
    expect(screen.getByText("Required")).toHaveClass("gen-field__help");
  });

  // @req FR:component-field/props.ref
  it("forwards a ref to the native input", () => {
    const a = createRef<HTMLInputElement>();
    const b = createRef<HTMLInputElement>();
    render(
      <>
        <Input aria-label="a" ref={a} />
        <TextField label="b" ref={b} />
      </>,
    );
    expect(a.current).toBeInstanceOf(HTMLInputElement);
    expect(b.current).toBeInstanceOf(HTMLInputElement);
  });

  // @req FR:component-field/access.label
  it("links the label and the help text through aria-describedby", () => {
    render(<TextField label="Name" help="Required" />);
    const input = screen.getByLabelText("Name");
    expect(input).toHaveAccessibleDescription("Required");
  });

  // @req FR:component-field/access.error
  it("sets aria-invalid when the state is error", () => {
    render(<TextField label="Name" state="error" />);
    expect(screen.getByLabelText("Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
