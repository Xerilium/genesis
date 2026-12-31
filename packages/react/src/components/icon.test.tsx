import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Icon } from "../index";

describe("Icon", () => {
  // @req FR:component-icon/props.@component
  it("exports Icon", () => {
    const { container } = render(<Icon path="M0 0" />);
    expect(container.querySelector("svg.gen-icon")).toBeInTheDocument();
  });

  // @req FR:component-icon/props.set
  it("draws the path on a 16, 20, or 24 pixel grid", () => {
    const { container } = render(
      <>
        <Icon path="M1 1" />
        <Icon path="M2 2" size={20} />
        <Icon path="M3 3" size={24} />
      </>,
    );
    const svgs = [...container.querySelectorAll("svg")];
    expect(svgs.map((s) => s.getAttribute("width"))).toEqual([
      "16",
      "20",
      "24",
    ]);
    expect(svgs.map((s) => s.querySelector("path")!.getAttribute("d"))).toEqual(
      ["M1 1", "M2 2", "M3 3"],
    );
  });

  // @req FR:component-icon/access.decorative
  it("hides itself from assistive technology unless it has an aria-label", () => {
    const { container } = render(
      <>
        <Icon path="M0 0" />
        <Icon path="M0 0" aria-label="Done" />
      </>,
    );
    const [plain, named] = [...container.querySelectorAll("svg")];
    expect(plain).toHaveAttribute("aria-hidden", "true");
    expect(named).not.toHaveAttribute("aria-hidden");
    expect(named).toHaveAttribute("role", "img");
  });
});
