import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Flag, Head, Button } from "../index";

describe("Flag", () => {
  // @req FR:react/components.flag.status
  it("renders neutral with no status class and an icon plus label", () => {
    const { container } = render(<Flag>Pending</Flag>);
    const flag = container.firstElementChild!;
    expect(flag).toHaveClass("gen-flag");
    expect(flag.className).not.toMatch(/gen-flag--(success|info|warning)/);
    expect(flag.querySelector("svg.gen-icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByText("Pending")).toHaveClass("gen-flag__label");
  });

  // @req FR:react/components.flag.status
  it.each([
    ["success", "gen-flag--success"],
    ["info", "gen-flag--info"],
    ["warning", "gen-flag--warning"],
    ["danger", "gen-flag--danger"],
    ["intelligence", "gen-flag--ai"],
  ] as const)("maps status %s to %s", (status, cls) => {
    const { container } = render(<Flag status={status}>Label</Flag>);
    expect(container.firstElementChild).toHaveClass("gen-flag", cls);
  });

  // @req FR:react/components.flag.size
  // @req FR:react/components.flag.emphasis
  it("maps size and emphasis", () => {
    const { container } = render(
      <Flag status="success" size="compact" emphasis="quiet">
        Approved
      </Flag>,
    );
    expect(container.firstElementChild).toHaveClass(
      "gen-flag--compact",
      "gen-flag--quiet",
    );
  });

  // @req FR:react/components.flag.emphasis
  it("keeps the edge of an intelligence flag when quiet is set", () => {
    const { container } = render(
      <Flag status="intelligence" emphasis="quiet">
        Generated draft
      </Flag>,
    );
    expect(container.firstElementChild).toHaveClass("gen-flag--ai");
    expect(container.firstElementChild).not.toHaveClass("gen-flag--quiet");
  });

  // @req FR:react/components.flag.icon
  it("replaces the icon", () => {
    const { container } = render(
      <Flag icon={<i data-testid="own" />}>Label</Flag>,
    );
    expect(screen.getByTestId("own")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  // @req FR:react/components.flag.static
  it("is not interactive and passes native attributes", () => {
    render(<Flag title="Status">Label</Flag>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTitle("Status")).toHaveClass("gen-flag");
  });
});

describe("Head", () => {
  // @req FR:react/components.head.level
  // @req FR:react/components.head.breadcrumb
  // @req FR:react/access.head
  it("renders a page head with a named breadcrumb and a current page", () => {
    const { container } = render(
      <Head
        title="Review request"
        breadcrumb={[
          { label: "Workspace", href: "#w" },
          { label: "Requests", href: "#r" },
          { label: "REQ-1042" },
        ]}
        actions={<Button importance="primary">Approve</Button>}
        description="Check the summary."
        meta={<Flag status="info">In review</Flag>}
      />,
    );
    expect(container.firstElementChild).toHaveClass("gen-head");
    expect(
      screen.getByRole("heading", { level: 1, name: "Review request" }),
    ).toHaveClass("gen-head__title");
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Workspace" })).toHaveAttribute(
      "href",
      "#w",
    );
    expect(screen.getByText("REQ-1042")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByRole("link", { name: "REQ-1042" })).toBeNull();
    expect(container.querySelector(".gen-head__actions")).not.toBeNull();
    expect(container.querySelector(".gen-head__desc")).not.toBeNull();
    expect(container.querySelector(".gen-head__meta")).not.toBeNull();
  });

  // @req FR:react/components.head.variant
  // @req FR:react/components.head.level
  it("renders a section head at level 2 by default", () => {
    const { container } = render(<Head variant="section" title="Open" />);
    expect(container.firstElementChild).toHaveClass(
      "gen-head",
      "gen-head--section",
    );
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
  });

  it("honors an explicit level", () => {
    render(<Head title="T" level={3} />);
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
  });

  // @req FR:react/components.head.intelligence
  it("adds the wash for contextual intelligence", () => {
    const { container } = render(
      <Head title="Draft" intelligence="contextual" />,
    );
    expect(container.firstElementChild).toHaveClass("gen-head--wash");
  });

  // @req FR:react/components.head.state
  // @req FR:react/access.head
  it("shows skeletons and a spoken label while loading", () => {
    const { container } = render(
      <Head title="Hidden" state="loading" loadingLabel="Loading request" />,
    );
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll(".gen-skeleton").length).toBeGreaterThan(
      0,
    );
    const spoken = screen.getByRole("heading", { name: "Loading request" });
    expect(spoken).toHaveClass("gen-sr");
    expect(screen.queryByText("Hidden")).toBeNull();
  });

  // @req FR:react/components.head.state
  // @req FR:react/access.head
  it("announces an error", () => {
    const { container } = render(
      <Head title="Review request" state="error" error="Approval failed." />,
    );
    expect(container.firstElementChild).toHaveClass("gen-head--error");
    expect(screen.getByRole("alert")).toHaveTextContent("Approval failed.");
    expect(
      screen.getByRole("heading", { name: "Review request" }),
    ).toBeVisible();
  });
});

describe("flag and head CSS", () => {
  // @req FR:react/css.roles
  it.each(["flag.css", "head.css"])("%s reads role values only", (file) => {
    const css = readFileSync(
      resolve(process.cwd(), "src/css", file),
      "utf8",
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/--gen-color-(?:accent|ramp|neutral)-/);
    for (const m of css.matchAll(/var\((--[\w-]+)/g))
      expect(m[1]).toMatch(/^--(gen-|flag-|head-)/);
  });
});
