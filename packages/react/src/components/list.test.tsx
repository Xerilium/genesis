import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { List, ListRow } from "../index";

describe("List and ListRow", () => {
  // @req FR:component-list/props.@component
  it("exports List and ListRow", () => {
    render(
      <List>
        <ListRow title="One" />
      </List>,
    );
    expect(screen.getByRole("list")).toHaveClass("gen-list");
    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });

  // @req FR:component-list/props.set
  it("accepts the row props", () => {
    render(
      <List>
        <ListRow
          title="Review"
          href="#r"
          meta="REQ-1"
          trailing={<span>In review</span>}
          selected
          intelligence="contextual"
          selectedLabel="chosen"
        />
        <ListRow title="Locked" disabled />
        <ListRow title="Busy" state="loading" loadingLabel="Wait" />
        <ListRow title="Bad" state="error" leading={<i data-testid="lead" />} />
      </List>,
    );
    expect(screen.getByText("REQ-1")).toHaveClass("gen-row__meta");
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(screen.getByText(", chosen")).toBeInTheDocument();
    expect(screen.getByText("Wait")).toBeInTheDocument();
    expect(screen.getByTestId("lead")).toBeInTheDocument();
    expect(document.querySelector(".gen-row--ai")).toBeInTheDocument();
    expect(document.querySelector(".is-disabled")).toBeInTheDocument();
  });

  // @req FR:component-list/props.state
  it("accepts state as default, loading, or error", () => {
    render(
      <List>
        <ListRow title="A" />
        <ListRow title="B" state="loading" />
        <ListRow title="C" state="error" />
      </List>,
    );
    expect(document.querySelectorAll(".gen-row--loading")).toHaveLength(1);
    expect(document.querySelectorAll(".gen-row--error")).toHaveLength(1);
  });

  // @req FR:component-list/props.element
  it("renders a link for href and a button for onClick alone", async () => {
    const onClick = vi.fn();
    render(
      <List>
        <ListRow title="Link" href="#x" />
        <ListRow title="Button" onClick={onClick} />
      </List>,
    );
    expect(screen.getByRole("link", { name: "Link" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Button" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  // @req FR:component-list/access.row
  it("announces a selected row and a loading row to screen readers", () => {
    render(
      <List>
        <ListRow title="Review" href="#r" selected />
        <ListRow title="Busy" state="loading" />
      </List>,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("Review , selected");
    expect(
      screen.getByText("Loading", { selector: ".gen-sr" }),
    ).toBeInTheDocument();
    expect(document.querySelector("[aria-busy='true']")).toBeInTheDocument();
  });
});
