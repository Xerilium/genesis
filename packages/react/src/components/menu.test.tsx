import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, Menu, MenuItem, MenuSeparator } from "../index";

const open = (props: Record<string, unknown> = {}, items?: React.ReactNode) =>
  render(
    <Menu
      label="Actions"
      trigger={(p) => <Button {...p}>Actions</Button>}
      {...props}
    >
      {items ?? (
        <>
          <MenuItem>Open</MenuItem>
          <MenuItem disabled>Locked</MenuItem>
          <MenuItem checked>Pinned</MenuItem>
          <MenuSeparator />
          <MenuItem>Last</MenuItem>
        </>
      )}
    </Menu>,
  );
const trigger = () => screen.getByRole("button", { name: "Actions" });

describe("Menu", () => {
  // @req FR:component-menu/props.@component
  it("exports Menu, MenuItem, and MenuSeparator", async () => {
    open({ defaultOpen: true });
    expect(screen.getByRole("menu", { name: "Actions" })).toHaveClass(
      "gen-menu",
    );
    expect(screen.getByRole("separator")).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem").length).toBeGreaterThan(0);
  });

  // @req FR:component-menu/props.menu
  it("accepts label, trigger, glass, open, defaultOpen, and onOpenChange", async () => {
    const onOpenChange = vi.fn();
    open({ glass: true, defaultOpen: true, onOpenChange });
    expect(screen.getByRole("menu")).toHaveClass("gen-menu--glass");
    await userEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // @req FR:component-menu/props.menu
  it("follows the open prop when it is set", () => {
    const { rerender } = open({ open: false });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    rerender(
      <Menu
        label="Actions"
        open
        trigger={(p) => <Button {...p}>Actions</Button>}
      >
        <MenuItem>Open</MenuItem>
      </Menu>,
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  // @req FR:component-menu/props.item
  it("accepts onSelect, icon, shortcut, danger, disabled, and checked on an item", async () => {
    const onSelect = vi.fn();
    open(
      { defaultOpen: true },
      <>
        <MenuItem
          onSelect={onSelect}
          icon={<i data-testid="ic" />}
          shortcut="Ctrl K"
          danger
        >
          Delete
        </MenuItem>
        <MenuItem disabled>Locked</MenuItem>
        <MenuItem checked>Pinned</MenuItem>
      </>,
    );
    expect(screen.getByTestId("ic")).toBeInTheDocument();
    expect(screen.getByText("Ctrl K")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Delete/ })).toHaveClass(
      "gen-menu__item--danger",
    );
    expect(screen.getByRole("menuitem", { name: "Locked" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(screen.getByRole("menuitem", { name: /Delete/ }));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  // @req FR:component-menu/props.trigger
  it("passes the trigger wiring to the trigger render function", () => {
    const seen: object[] = [];
    render(
      <Menu
        label="M"
        trigger={(p) => {
          seen.push(p);
          return <Button {...p}>T</Button>;
        }}
      />,
    );
    expect(Object.keys(seen[0]!).sort()).toEqual([
      "aria-controls",
      "aria-expanded",
      "aria-haspopup",
      "onClick",
      "onKeyDown",
      "ref",
    ]);
  });

  // @req FR:component-menu/props.ref
  it("forwards a ref to the native item", () => {
    const ref = createRef<HTMLButtonElement>();
    open({ defaultOpen: true }, <MenuItem ref={ref}>One</MenuItem>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  // @req FR:component-menu/access.trigger
  it("marks the trigger with aria-haspopup, aria-expanded, and aria-controls", async () => {
    open();
    expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger().getAttribute("aria-controls")).toBe(
      screen.getByRole("menu").id,
    );
  });

  // @req FR:component-menu/access.opening
  it("opens from the trigger on ArrowDown and ArrowUp", async () => {
    const user = userEvent.setup();
    open();
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus();
  });

  // @req FR:component-menu/access.keys
  it("moves focus with ArrowUp, ArrowDown, Home, and End", async () => {
    const user = userEvent.setup();
    open({ defaultOpen: true });
    screen.getByRole("menuitem", { name: "Open" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Pinned" }),
    ).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus();
  });

  // @req FR:component-menu/access.close
  it("closes on Escape with focus back on the trigger, and on Tab", async () => {
    const user = userEvent.setup();
    open();
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    await user.click(trigger());
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  // @req FR:component-menu/access.outside
  it("closes on a press outside the menu", async () => {
    open();
    await userEvent.click(trigger());
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  // @req FR:component-menu/access.roles
  it("gives an item the menuitem role, or menuitemcheckbox with aria-checked", () => {
    open({ defaultOpen: true });
    expect(screen.getByRole("menuitem", { name: "Open" })).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Pinned" }),
    ).toHaveAttribute("aria-checked", "true");
  });
});
