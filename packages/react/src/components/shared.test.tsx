import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Button,
  FilterPill,
  Icon,
  Input,
  List,
  ListRow,
  Menu,
  SplitButton,
  TextField,
  Toast,
} from "../index";

describe("shared component rules", () => {
  // @req FR:sdk-react/shared.classes
  it("renders the gen-* classes that each component props select", () => {
    const { container } = render(
      <>
        <Button importance="primary" intent="danger" size="small">
          A
        </Button>
        <Input aria-label="i" mono state="error" />
        <Toast title="T" status="success" />
        <FilterPill pressed>P</FilterPill>
        <FilterPill field="F" onRemove={() => {}}>
          V
        </FilterPill>
        <List>
          <ListRow title="R" intelligence="contextual" state="error" selected />
        </List>
        <Icon path="M0 0" />
        <SplitButton menu={null}>S</SplitButton>
        <Menu label="M" trigger={(p) => <Button {...p}>M</Button>} />
        <TextField label="L" />
      </>,
    );
    const has = (selector: string) =>
      expect(container.querySelector(selector), selector).not.toBeNull();
    has(".gen-btn.gen-btn--primary.gen-btn--danger.gen-btn--compact");
    has(".gen-input.gen-input--mono");
    has(".gen-toast.gen-toast--success");
    has(".gen-pill:not(.gen-pill--applied)");
    has(".gen-pill.gen-pill--applied");
    has(".gen-list .gen-row.gen-row--ai.gen-row--error.is-selected");
    has(".gen-icon");
    has(".gen-split");
    has(".gen-menu-host");
    has(".gen-field");
  });

  // @req FR:sdk-react/shared.passthrough
  it("passes native attributes through to the root element", () => {
    render(
      <>
        <Button data-testid="button" id="b" title="t">
          A
        </Button>
        <Input data-testid="input" aria-label="i" maxLength={5} />
        <TextField label="L" data-testid="field" maxLength={7} />
        <Toast data-testid="toast" id="t" title="T" />
        <FilterPill data-testid="pill" id="p">
          P
        </FilterPill>
        <FilterPill data-testid="applied" id="a" field="F" onRemove={() => {}}>
          V
        </FilterPill>
        <List data-testid="list" id="l">
          <ListRow data-testid="row" id="r" title="R" />
        </List>
        <Icon data-testid="icon" path="M0 0" />
        <SplitButton data-testid="split" id="s" menu={null}>
          S
        </SplitButton>
        <Menu
          data-testid="menu"
          id="m"
          label="M"
          trigger={(p) => <Button {...p}>M</Button>}
        />
      </>,
    );
    for (const id of [
      "button",
      "input",
      "field",
      "toast",
      "pill",
      "applied",
      "list",
      "row",
      "icon",
      "split",
      "menu",
    ]) {
      expect(screen.getByTestId(id), id).toBeInTheDocument();
    }
    expect(screen.getByTestId("toast")).toHaveAttribute("id", "t");
    expect(screen.getByTestId("toast")).toHaveClass("gen-toast");
    expect(screen.getByTestId("row").tagName).toBe("LI");
    expect(screen.getByTestId("split")).toHaveClass("gen-split");
    expect(screen.getByTestId("menu")).toHaveClass("gen-menu-host");
    expect(screen.getByTestId("applied")).toHaveClass("gen-pill--applied");
  });

  // @req FR:sdk-react/shared.strings
  it("takes built-in strings as props with an English default", () => {
    const labels = { dismiss: "Fermer", menu: "Plus", loading: "Chargement" };
    const { rerender } = render(
      <>
        <Toast title="T" onDismiss={() => {}} />
        <SplitButton menu={null}>S</SplitButton>
        <FilterPill field="F" onRemove={() => {}}>
          V
        </FilterPill>
        <List>
          <ListRow title="R" state="loading" />
        </List>
      </>,
    );
    expect(screen.getByLabelText("Close notification")).toBeInTheDocument();
    expect(screen.getByLabelText("More options")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit filter F: V")).toBeInTheDocument();
    expect(screen.getByLabelText("Remove filter F")).toBeInTheDocument();
    expect(screen.getByText("Loading")).toBeInTheDocument();
    rerender(
      <>
        <Toast title="T" onDismiss={() => {}} dismissLabel={labels.dismiss} />
        <SplitButton menu={null} menuLabel={labels.menu}>
          S
        </SplitButton>
        <FilterPill
          field="F"
          onRemove={() => {}}
          editLabel="Modifier"
          removeLabel="Retirer"
        >
          V
        </FilterPill>
        <List>
          <ListRow title="R" state="loading" loadingLabel={labels.loading} />
        </List>
      </>,
    );
    for (const text of ["Fermer", "Plus", "Modifier", "Retirer"]) {
      expect(screen.getByLabelText(text)).toBeInTheDocument();
    }
    expect(screen.getByText("Chargement")).toBeInTheDocument();
  });
});
