import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterPill } from "../index";

describe("FilterPill", () => {
  // @req FR:component-pill/props.@component
  it("exports FilterPill", () => {
    render(<FilterPill>Open</FilterPill>);
    expect(screen.getByRole("button", { name: "Open" })).toHaveClass(
      "gen-pill",
    );
  });

  // @req FR:component-pill/props.set
  it("accepts toggle props and applied props", async () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    const onEdit = vi.fn();
    render(
      <>
        <FilterPill pressed count={3} onClick={onClick}>
          Open
        </FilterPill>
        <FilterPill disabled>Closed</FilterPill>
        <FilterPill
          field="Status"
          onRemove={onRemove}
          onEdit={onEdit}
          editLabel="Change status"
          removeLabel="Clear status"
        >
          Open
        </FilterPill>
      </>,
    );
    expect(screen.getByText("3")).toHaveClass("gen-pill__count");
    expect(screen.getByRole("button", { name: "Closed" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Change status" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Clear status" }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledOnce();
  });

  // @req FR:component-pill/access.pressed
  it("sets aria-pressed on a toggle pill", () => {
    render(
      <>
        <FilterPill pressed>On</FilterPill>
        <FilterPill>Off</FilterPill>
      </>,
    );
    expect(screen.getByRole("button", { name: "On" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Off" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  // @req FR:component-pill/access.names
  it("names the edit and remove buttons of an applied pill with the field", () => {
    render(
      <FilterPill field="Status" onRemove={() => {}} onEdit={() => {}}>
        Open
      </FilterPill>,
    );
    expect(
      screen.getByRole("button", { name: "Edit filter Status: Open" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove filter Status" }),
    ).toBeInTheDocument();
  });
});
