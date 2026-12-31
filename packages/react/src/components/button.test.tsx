import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, Icon } from "../index";
import { readCss } from "../css/fixtures";

const sizeOf = (name: string) =>
  readCss("foundations.css").match(
    new RegExp(`--gen-size-${name}:\\s*(\\d+)px`),
  )![1];

describe("Button", () => {
  // @req FR:component-button/props.@component
  it("is exported by the package entry", () => {
    render(<Button>Run</Button>);
    expect(screen.getByRole("button", { name: "Run" })).toHaveClass("gen-btn");
  });

  // @req FR:component-button/props.importance
  it("maps importance to a class, with secondary as the default", () => {
    render(
      <>
        <Button importance="primary">P</Button>
        <Button>S</Button>
        <Button importance="tertiary">T</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "P" })).toHaveClass(
      "gen-btn--primary",
    );
    expect(screen.getByRole("button", { name: "S" })).not.toHaveClass(
      "gen-btn--primary",
      "gen-btn--subtle",
    );
    expect(screen.getByRole("button", { name: "T" })).toHaveClass(
      "gen-btn--subtle",
    );
  });

  // @req FR:component-button/props.intent
  it("maps the danger intent to a class", () => {
    render(
      <>
        <Button intent="danger">D</Button>
        <Button>N</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "D" })).toHaveClass(
      "gen-btn--danger",
    );
    expect(screen.getByRole("button", { name: "N" })).not.toHaveClass(
      "gen-btn--danger",
    );
  });

  // @req FR:component-button/props.intelligence
  it("maps intelligence to classes and renders the hero glow", () => {
    const { container } = render(
      <>
        <Button intelligence="contextual">C</Button>
        <Button intelligence="hero">H</Button>
        <Button>N</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "C" })).toHaveClass(
      "gen-btn--ctx",
    );
    expect(screen.getByRole("button", { name: "H" })).toHaveClass(
      "gen-btn--hero",
    );
    expect(container.querySelectorAll(".gen-btn__glow")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "N" }).className).not.toMatch(
      /ctx|hero/,
    );
  });

  // @req FR:component-button/props.size
  it("maps size to a class whose height is 32, 40, 48, or 56 pixels", () => {
    render(
      <>
        <Button size="small">S</Button>
        <Button>M</Button>
        <Button size="large">L</Button>
        <Button size="hero">H</Button>
      </>,
    );
    const cls = (n: string) =>
      screen.getByRole("button", { name: n }).className;
    expect(cls("S")).toContain("gen-btn--compact");
    expect(cls("M")).not.toMatch(/compact|--lg|--xl/);
    expect(cls("L")).toContain("gen-btn--lg");
    expect(cls("H")).toContain("gen-btn--xl");
    expect(["small", "medium", "large", "hero"].map(sizeOf)).toEqual([
      "32",
      "40",
      "48",
      "56",
    ]);
  });

  // @req FR:component-button/props.presentation
  it("shows only the icon in the icon presentation", () => {
    render(
      <Button
        presentation="icon"
        aria-label="Close"
        icon={<Icon path="M0 0" />}
      />,
    );
    const b = screen.getByRole("button", { name: "Close" });
    expect(b).toHaveClass("gen-btn--icon");
    expect(b.querySelector(".gen-btn__label")).toBeNull();
  });

  // @req FR:component-button/props.slots
  it("shows icon and iconEnd beside the label", () => {
    render(
      <Button
        icon={<span data-testid="start" />}
        iconEnd={<span data-testid="end" />}
      >
        Go
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Go" });
    const kids = [...b.children].map(
      (c) => c.getAttribute("data-testid") ?? c.className,
    );
    expect(kids).toEqual(["start", "gen-btn__label", "end"]);
  });

  // @req FR:component-button/props.busy
  it("accepts busy and disabled as booleans", () => {
    render(
      <>
        <Button disabled>D</Button>
        <Button busy>B</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "D" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "B" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  // @req FR:component-button/props.ref
  it("forwards a ref to the native button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>R</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  // @req FR:component-button/access.focus
  it("shows a 2px solid neutral focus ring at a 2px offset on :focus-visible", () => {
    const base = readCss("base.css");
    const ring = base.match(
      /\.gen-focusable:focus-visible,[^{]*\{([^}]*)\}/,
    )![1];
    expect(ring).toMatch(
      /outline:\s*var\(--gen-shape-focus-width\) solid var\(--gen-color-border-focus\)/,
    );
    expect(ring).toMatch(/outline-offset:\s*var\(--gen-shape-focus-offset\)/);
    const found = readCss("foundations.css");
    expect(found).toMatch(/--gen-shape-focus-width:\s*2px/);
    expect(found).toMatch(/--gen-shape-focus-offset:\s*2px/);
    expect(found).toMatch(
      /--gen-color-border-focus:\s*var\(--gen-color-neutral-950\)/,
    );
    render(<Button>F</Button>);
    expect(screen.getByRole("button")).toHaveClass("gen-focusable");
  });

  // @req FR:component-button/access.inert
  it("stays focusable and sets aria-disabled when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        A
      </Button>,
    );
    const a = screen.getByRole("button", { name: "A" });
    expect(a).toHaveAttribute("aria-disabled", "true");
    expect(a).not.toBeDisabled();
    await userEvent.click(a);
    expect(onClick).not.toHaveBeenCalled();
    a.focus();
    expect(a).toHaveFocus();
  });

  // @req FR:component-button/access.inert.busy
  it("sets aria-busy and ignores activation when busy", async () => {
    const onClick = vi.fn();
    render(
      <Button busy intelligence="contextual" onClick={onClick}>
        B
      </Button>,
    );
    const b = screen.getByRole("button", { name: "B" });
    expect(b).toHaveAttribute("aria-busy", "true");
    expect(b).toHaveClass("gen-btn--flux");
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  // @req FR:component-button/access.name
  it("names the icon presentation with the required aria-label", () => {
    render(
      <Button
        presentation="icon"
        aria-label="Close"
        icon={<Icon path="M0 0" />}
      />,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    // @ts-expect-error the icon presentation requires aria-label
    render(<Button presentation="icon" icon={<Icon path="M0 0" />} />);
  });
});
