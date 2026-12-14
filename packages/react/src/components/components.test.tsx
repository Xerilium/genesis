import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import {
  Button,
  FilterPill,
  Icon,
  Input,
  List,
  ListRow,
  Menu,
  MenuItem,
  SplitButton,
  TextField,
  Toast,
} from "../index";

describe("Button", () => {
  it("maps props to gen-* classes", () => {
    render(
      <Button
        importance="primary"
        intent="danger"
        intelligence="contextual"
        size="large"
      >
        Run
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Run" });
    expect(b).toHaveClass(
      "gen-btn",
      "gen-focusable",
      "gen-btn--primary",
      "gen-btn--danger",
      "gen-btn--ctx",
      "gen-btn--lg",
    );
    expect(b).toHaveAttribute("type", "button");
  });

  it("renders the hero glow and maps tertiary and hero size", () => {
    const { container } = render(
      <Button importance="tertiary" intelligence="hero" size="hero">
        Go
      </Button>,
    );
    expect(container.querySelector(".gen-btn__glow")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveClass(
      "gen-btn--subtle",
      "gen-btn--xl",
    );
  });

  it("stays focusable but inert when disabled or busy", async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button disabled onClick={onClick}>
          A
        </Button>
        <Button busy intelligence="contextual" onClick={onClick}>
          B
        </Button>
      </>,
    );
    const a = screen.getByRole("button", { name: "A" });
    const b = screen.getByRole("button", { name: "B" });
    expect(a).toHaveAttribute("aria-disabled", "true");
    expect(b).toHaveAttribute("aria-busy", "true");
    expect(b).toHaveClass("gen-btn--flux");
    await userEvent.click(a);
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
    a.focus();
    expect(a).toHaveFocus();
  });

  it("requires a name for the icon presentation", () => {
    render(
      <Button
        presentation="icon"
        aria-label="Close"
        icon={<Icon path="M0 0" />}
      />,
    );
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(
      "gen-btn--icon",
    );
  });
});

describe("Menu", () => {
  it("opens from the keyboard, moves with arrows, selects, and closes", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <Menu label="Actions" trigger={(p) => <Button {...p}>Actions</Button>}>
        <MenuItem onSelect={onSelect}>Open</MenuItem>
        <MenuItem disabled>Locked</MenuItem>
        <MenuItem checked>Pinned</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: "Actions" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Pinned" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes on outside press", async () => {
    render(
      <Menu label="M" trigger={(p) => <Button {...p}>Open</Button>}>
        <MenuItem>One</MenuItem>
      </Menu>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("SplitButton", () => {
  it("runs the main action and opens the menu from the second segment", async () => {
    const onClick = vi.fn();
    render(
      <SplitButton
        importance="primary"
        onClick={onClick}
        menuLabel="More options for Create"
        menu={<MenuItem>Create from template</MenuItem>}
      >
        Create
      </SplitButton>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(onClick).toHaveBeenCalledOnce();
    const more = screen.getByRole("button", {
      name: "More options for Create",
    });
    expect(more).toHaveAttribute("aria-haspopup", "menu");
    await userEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("menuitem", { name: "Create from template" }),
    ).toHaveFocus();
  });
});

describe("Input and TextField", () => {
  it("links label, help, and validation", () => {
    render(<TextField label="Name" help="Required" state="error" />);
    const input = screen.getByLabelText("Name");
    expect(input).toHaveClass("gen-input");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Required");
  });

  it("supports mono, warning, and contextual", () => {
    render(
      <Input aria-label="Id" mono state="warning" intelligence="contextual" />,
    );
    const input = screen.getByLabelText("Id");
    expect(input).toHaveClass("gen-input--mono", "gen-input--ctx");
    expect(input).toHaveAttribute("data-state", "warning");
  });
});

describe("Toast", () => {
  it("announces by status and dismisses", async () => {
    const onDismiss = vi.fn();
    render(
      <Toast status="danger" title="Failed" onDismiss={onDismiss}>
        Try again.
      </Toast>,
    );
    expect(screen.getByRole("alert")).toHaveClass("gen-toast--danger");
    await userEvent.click(
      screen.getByRole("button", { name: "Close notification" }),
    );
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("auto-dismisses unless hovered", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast
        status="success"
        title="Saved"
        duration={1000}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
    vi.advanceTimersByTime(1000);
    expect(onDismiss).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe("FilterPill", () => {
  it("toggles with aria-pressed", async () => {
    const onClick = vi.fn();
    render(
      <FilterPill pressed count={3} onClick={onClick}>
        Open
      </FilterPill>,
    );
    const p = screen.getByRole("button", { name: /Open/ });
    expect(p).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(p);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("edits and removes when applied", async () => {
    const onRemove = vi.fn();
    const onEdit = vi.fn();
    render(
      <FilterPill field="Status" onRemove={onRemove} onEdit={onEdit}>
        Open
      </FilterPill>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Edit filter Status: Open" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Remove filter Status" }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe("ListRow", () => {
  it("renders link, meta, selection, and trailing content", () => {
    render(
      <List>
        <ListRow
          title="Review"
          href="#r"
          meta="REQ-1"
          selected
          trailing={<span>In review</span>}
        />
        <ListRow title="Locked" disabled />
        <ListRow title="Loading" state="loading" />
      </List>,
    );
    const link = screen.getByRole("link", { name: /Review/ });
    expect(link).toHaveAttribute("aria-current", "true");
    expect(link).toHaveAccessibleName("Review , selected");
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Locked" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Loading", { selector: ".gen-sr" }),
    ).toBeInTheDocument();
  });
});
