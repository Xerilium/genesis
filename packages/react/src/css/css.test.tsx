import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Button,
  FilterPill,
  Icon,
  Input,
  List,
  ListRow,
  Menu,
  MenuItem,
  MenuSeparator,
  SplitButton,
  TextField,
  Toast,
} from "../index";
import {
  allCss,
  atRuleBodies,
  classesIn,
  readCss,
  sourceFiles,
} from "./fixtures";

const css = allCss();
const componentCss = sourceFiles()
  .filter((f) => f !== "foundations.css")
  .map((f) => readCss(f).replace(/\/\*[\s\S]*?\*\//g, ""))
  .join("\n");
const defined = classesIn(css);

function markup(): string {
  const noop = () => {};
  return renderToStaticMarkup(
    <>
      <Button
        importance="primary"
        intent="danger"
        intelligence="hero"
        size="hero"
        busy
        icon={<Icon path="M0 0" />}
      >
        Run
      </Button>
      <Button
        presentation="icon"
        aria-label="Close"
        icon={<Icon path="M0 0" />}
      />
      <SplitButton defaultOpen menu={<MenuItem>One</MenuItem>}>
        Save
      </SplitButton>
      <Input mono state="warning" intelligence="contextual" aria-label="Id" />
      <TextField label="Name" help="Required" state="error" />
      <Menu
        label="Actions"
        defaultOpen
        glass
        trigger={(p) => <Button {...p}>Open</Button>}
      >
        <MenuItem icon={<Icon path="M0 0" />} shortcut="Ctrl+O" checked danger>
          Open
        </MenuItem>
        <MenuSeparator />
      </Menu>
      <Toast status="danger" title="Failed" onDismiss={noop} actions={<span />}>
        Try again.
      </Toast>
      <FilterPill pressed count={2}>
        Open
      </FilterPill>
      <FilterPill field="Status" onRemove={noop} onEdit={noop}>
        Open
      </FilterPill>
      <List>
        <ListRow
          title="One"
          href="/one"
          selected
          meta="m"
          trailing="t"
          intelligence="contextual"
        />
        <ListRow title="Two" state="loading" />
        <ListRow title="Three" state="error" leading="!" />
        <ListRow title="Four" disabled />
      </List>
    </>,
  );
}

describe("sdk-css markup and naming", () => {
  // @req FR:sdk-css/css.markup
  it("styles every class that the components render, with no JavaScript", () => {
    const rendered = new Set(
      [...markup().matchAll(/class="([^"]+)"/g)].flatMap((m) =>
        m[1]!.split(/\s+/),
      ),
    );
    expect(rendered.size).toBeGreaterThan(20);
    const unstyled = [...rendered].filter((c) => !defined.has(c));
    expect(unstyled).toEqual([]);
    expect(css).not.toMatch(/expression\(|javascript:/i);
  });

  // @req FR:sdk-css/css.prefix
  it("prefixes every class with gen- and every custom property with --gen-", () => {
    const classes = [...defined].filter((c) => !c.startsWith("gen-"));
    expect(classes.sort()).toEqual([
      "is-active",
      "is-disabled",
      "is-focus",
      "is-hover",
      "is-selected",
    ]);
    const props = new Set(
      [...css.matchAll(/(?<![\w-])(--[a-z][\w-]*)/g)].map((m) => m[1]!),
    );
    expect(props.size).toBeGreaterThan(100);
    expect([...props].filter((p) => !p.startsWith("--gen-"))).toEqual([]);
  });

  // @req FR:sdk-css/css.states
  it("renders each reference state through an is-* class", () => {
    for (const state of ["hover", "active", "focus", "selected", "disabled"]) {
      expect(defined, `is-${state}`).toContain(`is-${state}`);
    }
  });

  // @req FR:sdk-css/css.focusable
  it("shows the focus ring on :focus-visible only", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.gen-focusable:focus-visible,\s*\.is-focus\s*\{[^}]*outline:[^;]*--gen-shape-focus-width/,
    );
    const selectors = [
      ...css.matchAll(/([^{}]*\.gen-focusable[^{}]*:focus[^{}]*)\{/g),
    ]
      .flatMap((m) => m[1]!.split(","))
      .map((s) => s.trim())
      .filter((s) => /\.gen-focusable[^ ]*:focus/.test(s));
    expect(selectors.length).toBeGreaterThan(0);
    for (const s of selectors) {
      expect(s, s).toMatch(/:focus-visible|:focus:not\(:focus-visible\)/);
    }
  });

  // @req FR:sdk-css/css.roles
  it("reads role values only in component rules", () => {
    expect(componentCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(componentCss).not.toMatch(
      /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*[\d.]/,
    );
    expect(componentCss).not.toMatch(/(?<![\w-])(?:white|black)(?![\w-])/);
    expect(componentCss).not.toMatch(
      /--gen-color-(?:neutral|brand-\d|violet|accent|fill|info-)/,
    );
  });
});

describe("sdk-css modes", () => {
  const foundations = readCss("foundations.css");
  const base = readCss("base.css");

  // @req FR:sdk-css/modes.@attr
  it("selects each mode with the data-gen-mode attribute", () => {
    for (const mode of ["light", "dark", "contrast", "auto"]) {
      expect(foundations).toContain(`[data-gen-mode="${mode}"]`);
    }
  });

  // @req FR:sdk-css/modes.scope
  it("scopes a mode to the attribute carrier with no element qualifier", () => {
    for (const mode of ["dark", "contrast"]) {
      expect(foundations).toMatch(
        new RegExp(`(^|\\n)\\[data-gen-mode="${mode}"\\] \\{`),
      );
    }
    expect(foundations).not.toMatch(/(html|body)\[data-gen-mode/);
  });

  // @req FR:sdk-css/modes.base
  it("sets canvas, text color, font, and size on the attribute carrier", () => {
    const rule = base.match(/\n\[data-gen-mode\] \{([^}]*)\}/)?.[1] ?? "";
    for (const prop of ["background", "color", "font-family", "font-size"]) {
      expect(rule, prop).toMatch(new RegExp(`(^|\\s)${prop}:`));
    }
  });
});

describe("sdk-css access", () => {
  // @req FR:sdk-css/access.motion
  it("removes nonessential movement and keeps static states", () => {
    const [body] = atRuleBodies(
      readCss("base.css"),
      "@media (prefers-reduced-motion: reduce)",
    );
    expect(body).toMatch(/animation:\s*none/);
    expect(body).toMatch(/transition-duration:\s*1ms/);
    expect(body).toMatch(/\.gen-skeleton\s*\{[^}]*background:/);
    expect(body).toMatch(/\.gen-spinner\s*\{[^}]*border-style:\s*dotted/);
  });

  // @req FR:sdk-css/access.touch
  it("grows compact controls to 44px under a coarse pointer", () => {
    for (const file of ["button.css", "filter-pill.css", "menu.css"]) {
      const bodies = atRuleBodies(readCss(file), "@media (pointer: coarse)");
      expect(bodies.length, file).toBeGreaterThan(0);
      expect(bodies.join("\n"), file).toMatch(/min-block-size:\s*44px/);
    }
  });

  // @req FR:sdk-css/access.forced
  it("swaps gradient edges for system colors under forced colors", () => {
    const system = /ButtonText|ButtonFace|Highlight|CanvasText|Canvas|GrayText/;
    for (const file of ["button.css", "filter-pill.css", "floating.css"]) {
      const bodies = atRuleBodies(
        readCss(file),
        "@media (forced-colors: active)",
      );
      expect(bodies.length, file).toBeGreaterThan(0);
      for (const body of bodies) expect(body, file).toMatch(system);
    }
    const button = atRuleBodies(
      readCss("button.css"),
      "@media (forced-colors: active)",
    ).join("\n");
    expect(button).toMatch(
      /\.gen-btn--hero\s*\{[^}]*border-color:\s*Highlight/,
    );
    expect(button).toMatch(/\.gen-btn__glow\s*\{[^}]*display:\s*none/);
  });
});
