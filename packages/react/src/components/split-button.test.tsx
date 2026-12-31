import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MenuItem, SplitButton } from "../index";

describe("SplitButton", () => {
  // @req FR:component-split-button/props.@component
  it("exports SplitButton with a main action and a menu segment", () => {
    render(<SplitButton menu={<MenuItem>One</MenuItem>}>Create</SplitButton>);
    expect(screen.getByRole("group")).toHaveClass("gen-split");
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  // @req FR:component-split-button/props.set
  it("accepts the button props and the menu props", async () => {
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <SplitButton
        importance="primary"
        size="large"
        onClick={onClick}
        menuLabel="More options for Create"
        menu={<MenuItem>Create from template</MenuItem>}
        onOpenChange={onOpenChange}
      >
        Create
      </SplitButton>,
    );
    expect(screen.getByRole("button", { name: "Create" })).toHaveClass(
      "gen-btn--primary",
      "gen-btn--lg",
    );
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(onClick).toHaveBeenCalledOnce();
    const more = screen.getByRole("button", {
      name: "More options for Create",
    });
    await userEvent.click(more);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(
      screen.getByRole("menuitem", { name: "Create from template" }),
    ).toHaveFocus();
  });

  // @req FR:component-split-button/props.set
  it("disables both segments and opens by default when asked", () => {
    render(
      <SplitButton disabled menu={<MenuItem>One</MenuItem>}>
        Create
      </SplitButton>,
    );
    for (const b of screen.getAllByRole("button"))
      expect(b).toHaveAttribute("aria-disabled", "true");
    cleanup();
    render(
      <SplitButton defaultOpen menu={<MenuItem>One</MenuItem>}>
        Create
      </SplitButton>,
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});
