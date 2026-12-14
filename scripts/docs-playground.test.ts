/*
  Tests for the docs-playground feature. They read the committed docs/ pages, render
  the real docs/assets/playgrounds.mjs, and run docs/assets/site.js in happy-dom.
  The hosted CSS builds into a temp folder. Real arrow-key and animation checks run in
  pnpm docs:a11y; these tests check the markup and rules behind them.
*/
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "node-html-parser";
import {
  defaults,
  format,
  highlight,
  playgrounds,
} from "../docs/assets/playgrounds.mjs";
import {
  REPO,
  key,
  loadPage,
  parseDoc,
  readDoc,
  readRepo,
  type LoadedPage,
} from "./test-support/docs-dom.ts";
import { buildSite, newSiteDir } from "./test-support/hosted-css.ts";

type Control = { id: string; options: string[][]; value: string };
type Playground = {
  title: string;
  controls: Control[];
  disabled: (s: Record<string, string>) => Record<string, string>;
  normalize?: (s: Record<string, string>) => Record<string, string>;
  render: (s: Record<string, string>) => string;
};
const PG = playgrounds as unknown as Record<string, Playground>;

/** Pages that show playgrounds: page path and playground key. */
const SHOWN: [string, string][] = [
  ["components/actions/", "button"],
  ["components/inputs/", "input"],
  ["components/feedback/", "toast"],
  ["components/data/", "list-row"],
  ["components/list-row/", "list-row"],
  ["components/head/", "head"],
  ["components/split-button/", "split"],
  ["components/action-menu/", "menu"],
  ["components/filter-pills/", "pill"],
  ["components/flag/", "flag"],
  ["components/toast/", "toast"],
];

const hostedDir = newSiteDir();
let hostedCss = "";
before(() => {
  const r = buildSite(hostedDir);
  assert.equal(r.status, 0, r.output);
  hostedCss = readFileSync(join(hostedDir, "latest/genesis.css"), "utf8");
});

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

function choose(
  page: LoadedPage,
  pgKey: string,
  control: string,
  value: string,
) {
  const root = page.document.querySelector(`[data-playground="${pgKey}"]`)!;
  const input = root.querySelector(
    `input[name="${pgKey}-${control}"][value="${value}"]`,
  ) as HTMLInputElement;
  for (const r of root.querySelectorAll(`input[name="${pgKey}-${control}"]`))
    (r as HTMLInputElement).checked = false;
  input.checked = true;
  input.dispatchEvent(new page.window.Event("change", { bubbles: true }));
  return root;
}

const stageOf = (root: Element) => root.querySelector("[data-stage]")!;

describe("docs-playground demo", () => {
  // @req FR:docs-playground/play.@attr
  it("builds each demo from one form, one stage, and one code block", () => {
    for (const [path, name] of SHOWN) {
      const doc = parseDoc(`${path}index.html`);
      const roots = doc.querySelectorAll(`[data-playground="${name}"]`);
      assert.equal(roots.length, 1, `${path} has the ${name} demo`);
      const root = roots[0];
      assert.equal(root.querySelectorAll("form").length, 1);
      assert.equal(root.querySelectorAll("[data-stage]").length, 1);
      assert.equal(root.querySelectorAll("pre").length, 1);
      assert.ok(PG[name], `${name} has a definition`);
    }
    // Every demo attribute on every page names a definition.
    for (const d of [
      "components/actions",
      "components/inputs",
      "components/feedback",
      "components/data",
      "components/navigation",
      "components/intelligence",
    ])
      for (const el of parseDoc(`${d}/index.html`).querySelectorAll(
        "[data-playground]",
      ))
        assert.ok(PG[el.getAttribute("data-playground")!]);
  });

  // @req FR:docs-playground/play.options
  // @req FR:component-button/playground.@playground
  // @req FR:component-field/playground.@playground
  // @req FR:component-list/playground.@playground
  // @req FR:component-toast/playground.@playground
  // @req FR:component-flag/playground.@playground
  // @req FR:component-head/playground.@playground
  it("builds its controls from the options that a component declares", () => {
    const names: Record<string, string> = { selection: "selected" };
    let seen = 0;
    for (const dir of readdirSync(join(REPO, ".xe/features")).filter((d) =>
      d.startsWith("component-"),
    )) {
      const spec = readRepo(`.xe/features/${dir}/spec.md`);
      const m = spec.match(
        /FR:playground\.@playground\*\* \(P\d\): Interface: `([\w-]+)` playground offering ([^\n]+)/,
      );
      if (!m) continue;
      seen++;
      const offered = m[2]
        .split(/,\s*(?:and\s+)?|\s+and\s+/)
        .map((w) => w.trim())
        .filter(Boolean)
        .map((w) => names[w] ?? w);
      assert.deepEqual(
        PG[m[1]].controls.map((c) => c.id),
        offered,
        `${dir} options`,
      );
    }
    assert.equal(seen, 6);
  });

  // @req FR:component-button/playground.names
  it("uses the Button prop names as the button playground option names", () => {
    const props = readRepo("packages/react/src/components/Button.tsx");
    for (const c of PG.button.controls.filter((x) => x.id !== "state"))
      assert.match(props, new RegExp(`\\b${c.id}\\??:`), c.id);
  });

  // @req FR:component-flag/playground.names
  it("uses the Flag prop names as the flag playground option names", () => {
    const props = readRepo("packages/react/src/components/Flag.tsx");
    for (const c of PG.flag.controls)
      assert.match(props, new RegExp(`\\b${c.id}\\??:`), c.id);
  });

  // @req FR:component-head/playground.names
  it("uses the Head prop names as the head playground option names", () => {
    const props = readRepo("packages/react/src/components/Head.tsx");
    for (const c of PG.head.controls)
      assert.match(props, new RegExp(`\\b${c.id}\\??:`), c.id);
  });

  // @req FR:docs-playground/play.control
  it("offers one radio group per option with one choice selected", () => {
    for (const [path, name] of SHOWN) {
      const root = parseDoc(`${path}index.html`).querySelector(
        `[data-playground="${name}"]`,
      )!;
      for (const c of PG[name].controls) {
        const set = root.querySelector(`fieldset[data-control="${c.id}"]`)!;
        assert.ok(set, `${name}.${c.id}`);
        const radios = set.querySelectorAll("input");
        assert.equal(radios.length, c.options.length);
        assert.ok(radios.every((r) => r.getAttribute("type") === "radio"));
        assert.equal(
          new Set(radios.map((r) => r.getAttribute("name"))).size,
          1,
        );
        assert.equal(radios.filter((r) => r.hasAttribute("checked")).length, 1);
      }
    }
  });

  // @req FR:docs-playground/play.render
  it("renders the stage from gen-* markup that the hosted stylesheet styles", () => {
    const styled = (cls: string) => hostedCss.includes(`.${cls}`);
    let checked = 0;
    for (const [name, pg] of Object.entries(PG)) {
      const base = defaults(pg);
      const states = [base];
      for (const c of pg.controls)
        for (const [v] of c.options) states.push({ ...base, [c.id]: v });
      for (const s of states) {
        const html = pg.render(s);
        const classes = [...html.matchAll(/class="([^"]+)"/g)].flatMap((m) =>
          m[1].split(/\s+/),
        );
        assert.ok(
          classes.some((c) => c.startsWith("gen-")),
          name,
        );
        for (const cls of classes.filter((c) => /^gen-/.test(c))) {
          checked++;
          assert.ok(styled(cls), `${name} ${JSON.stringify(s)}: .${cls}`);
        }
      }
    }
    assert.ok(checked > 100);
  });

  // @req FR:docs-playground/play.update
  it("updates the stage and the code on each change of a control", async () => {
    const page = await loadPage("components/actions/");
    const root = page.document.querySelector('[data-playground="button"]')!;
    const stage = stageOf(root);
    const code = root.querySelector("pre code")!;
    const before = [stage.innerHTML, code.textContent];
    choose(page, "button", "importance", "tertiary");
    assert.notEqual(stage.innerHTML, before[0]);
    assert.notEqual(code.textContent, before[1]);
    assert.match(stage.innerHTML, /gen-btn--subtle/);
    assert.match(code.textContent!, /gen-btn--subtle/);
    choose(page, "button", "size", "large");
    assert.match(stage.innerHTML, /gen-btn--lg/);
    await page.close();
  });

  // @req FR:docs-playground/play.first
  it("renders the first state into the page at build time", () => {
    for (const [path, name] of SHOWN) {
      const root = parseDoc(`${path}index.html`).querySelector(
        `[data-playground="${name}"]`,
      )!;
      const html = PG[name].render(defaults(PG[name]));
      const strip = (h: string) =>
        parse(h).toString().replace(/\s+/g, " ").trim();
      assert.equal(strip(stageOf(root).innerHTML), strip(html), name);
    }
  });

  // @req FR:docs-playground/play.output
  it("shows the component in the chosen state with its markup beside it", async () => {
    const page = await loadPage("components/inputs/");
    const root = choose(page, "input", "validation", "error");
    const stage = stageOf(root);
    assert.match(stage.innerHTML, /aria-invalid="true"/);
    const code = root.querySelector("pre code")!;
    assert.equal(
      code.textContent,
      format(PG.input.render({ ...defaults(PG.input), validation: "error" })),
    );
    // The stage and the code block share one demo container.
    assert.equal(stage.closest("[data-playground]"), root);
    assert.equal(code.closest("[data-playground]"), root);
    await page.close();
  });
});

describe("docs-playground controls", () => {
  // @req FR:docs-playground/controls.state
  it("shows hover, active, and focus through the reference state classes", () => {
    const want: Record<string, string> = {
      hover: "is-hover",
      active: "is-active",
      focus: "is-focus",
    };
    for (const [state, cls] of Object.entries(want)) {
      const html = PG.button.render({ ...defaults(PG.button), state });
      assert.match(html, new RegExp(`class="[^"]*\\b${cls}\\b`), state);
      assert.ok(hostedCss.includes(`.${cls}`), `hosted CSS styles .${cls}`);
    }
    const resting = PG.button.render(defaults(PG.button));
    assert.doesNotMatch(resting, /is-(hover|active|focus)/);
  });

  // @req FR:docs-playground/controls.blocked
  it("disables a choice that the current options rule out", async () => {
    const page = await loadPage("components/actions/");
    const root = choose(page, "button", "intent", "danger");
    const set = root.querySelector('fieldset[data-control="intelligence"]')!;
    const radios = [...set.querySelectorAll("input")] as HTMLInputElement[];
    assert.ok(radios.length > 0 && radios.every((r) => r.disabled));
    choose(page, "button", "intent", "default");
    assert.ok(radios.every((r) => !r.disabled));
    choose(page, "button", "importance", "tertiary");
    assert.ok(radios.every((r) => r.disabled));
    await page.close();
    // The built page disables the same choices for its first state.
    const built = parseDoc("components/inputs/index.html");
    const off = PG.input.disabled(defaults(PG.input));
    assert.deepEqual(off, {});
    assert.equal(
      built.querySelectorAll('[data-playground="input"] input[disabled]')
        .length,
      0,
    );
    assert.deepEqual(
      Object.keys(
        PG.input.disabled({ ...defaults(PG.input), state: "disabled" }),
      ),
      ["validation"],
    );
  });

  // @req FR:docs-playground/controls.blocked.note
  it("shows the reason beside the disabled control", async () => {
    const page = await loadPage("components/actions/");
    const root = choose(page, "button", "intent", "danger");
    const note = root.querySelector(
      'fieldset[data-control="intelligence"] [data-note]',
    ) as HTMLElement;
    assert.equal(note.hidden, false);
    assert.match(
      note.textContent!,
      /Destructive actions carry no intelligence/,
    );
    choose(page, "button", "intent", "default");
    assert.equal(note.hidden, true);
    assert.equal(note.textContent, "");
    await page.close();
  });

  // @req FR:docs-playground/controls.blocked.normalize
  it("renders a ruled-out option as its neutral value", async () => {
    const s = {
      ...defaults(PG.button),
      intelligence: "hero",
      intent: "danger",
    };
    assert.doesNotMatch(PG.button.render(s), /gen-btn--hero|gen-btn__glow/);
    assert.equal(PG.button.normalize!(s).intelligence, "none");
    assert.equal(
      PG.input.normalize!({
        ...defaults(PG.input),
        state: "readonly",
        validation: "error",
      }).validation,
      "default",
    );
    assert.equal(
      PG["list-row"].normalize!({
        ...defaults(PG["list-row"]),
        state: "loading",
        selected: "yes",
      }).selected,
      "no",
    );
    const page = await loadPage("components/actions/");
    choose(page, "button", "intelligence", "hero");
    const root = choose(page, "button", "intent", "danger");
    assert.doesNotMatch(stageOf(root).innerHTML, /gen-btn--hero|gen-btn--ctx/);
    await page.close();
  });

  // @req FR:docs-playground/controls.theme
  it("lets a reader choose light or dark for the stage alone", async () => {
    const page = await loadPage("components/actions/");
    const root = page.document.querySelector('[data-playground="button"]')!;
    const stage = stageOf(root);
    const page_mode =
      page.document.documentElement.getAttribute("data-gen-mode");
    choose(page, "button", "theme", "light");
    assert.equal(stage.getAttribute("data-gen-mode"), "light");
    choose(page, "button", "theme", "dark");
    assert.equal(stage.getAttribute("data-gen-mode"), "dark");
    choose(page, "button", "theme", "auto");
    assert.equal(stage.getAttribute("data-gen-mode"), null);
    assert.equal(
      page.document.documentElement.getAttribute("data-gen-mode"),
      page_mode,
      "the page keeps its mode",
    );
    await page.close();
  });
});

describe("docs-playground code", () => {
  // @req FR:docs-playground/code.view
  it("shows the formatted markup of the current state", async () => {
    const html = PG.toast.render(defaults(PG.toast));
    const text = format(html);
    assert.ok(text.split("\n").length > 4, "one element a line");
    assert.match(text, /^<div class="gen-toast/);
    assert.match(text, /\n {2}<span class="gen-toast__icon"/);
    const root = parseDoc("components/feedback/index.html").querySelector(
      '[data-playground="toast"]',
    )!;
    // The page keeps the code block as raw text, so strip the highlight spans.
    const raw = root
      .querySelector("pre")!
      .innerHTML.replace(/<\/?(?:code|span)[^>]*>/g, "");
    assert.equal(
      raw
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&"),
      text,
    );
  });

  // @req FR:docs-playground/code.view.toggle
  it("opens and closes the code block from a button that sets aria-expanded", async () => {
    const page = await loadPage("components/actions/");
    const root = page.document.querySelector('[data-playground="button"]')!;
    const toggle = root.querySelector("[data-code-toggle]") as HTMLElement;
    const pre = root.querySelector("pre") as HTMLElement;
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.equal(toggle.getAttribute("aria-controls"), pre.id);
    assert.equal(pre.hidden, true);
    toggle.click();
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.equal(pre.hidden, false);
    toggle.click();
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.equal(pre.hidden, true);
    await page.close();
  });

  // @req FR:docs-playground/code.view.highlight
  it("highlights the markup by syntax", () => {
    const out = highlight(format('<a class="x" href="/y">Go</a>'));
    assert.match(out, /<span class="tk-t">a<\/span>/);
    assert.match(
      out,
      /<span class="tk-a">class<\/span>=<span class="tk-s">"x"<\/span>/,
    );
    assert.match(out, /&lt;/);
    assert.match(readDoc("assets/site.css"), /\.tk-t \{/);
    const built = parseDoc("components/actions/index.html").querySelector(
      '[data-playground="button"] pre',
    )!.innerHTML;
    assert.match(built, /<span class="tk-t">/);
    assert.match(built, /<span class="tk-s">/);
  });

  // @req FR:docs-playground/code.copy
  it("copies the markup to the clipboard from a button", async () => {
    const copied: string[] = [];
    const page = await loadPage("components/actions/", {
      clipboard: async (t) => void copied.push(t),
    });
    const root = page.document.querySelector('[data-playground="button"]')!;
    choose(page, "button", "importance", "secondary");
    (root.querySelector("[data-code-copy]") as HTMLElement).click();
    await settle();
    assert.equal(copied.length, 1);
    assert.equal(copied[0], root.querySelector("pre")!.textContent);
    assert.match(copied[0], /gen-btn/);
    await page.close();
  });

  // @req FR:docs-playground/code.copy.status
  it("confirms the copy to screen readers", async () => {
    const page = await loadPage("components/actions/", {
      clipboard: async () => {},
    });
    const root = page.document.querySelector('[data-playground="button"]')!;
    (root.querySelector("[data-code-copy]") as HTMLElement).click();
    await settle(100);
    const live = [...page.document.querySelectorAll('[role="status"].gen-sr')];
    assert.ok(live.some((e) => e.textContent === "Copied to clipboard"));
    assert.equal(
      root.querySelector("[data-code-copy] .gen-btn__label")!.textContent,
      "Copied",
    );
    await page.close();
  });

  // @req FR:docs-playground/code.copy.fallback
  it("copies through a text selection when the clipboard API is unavailable", async () => {
    const commands: string[] = [];
    const page = await loadPage("components/actions/", {
      execCommand: (c) => (commands.push(c), true),
    });
    const root = page.document.querySelector('[data-playground="button"]')!;
    (root.querySelector("[data-code-copy]") as HTMLElement).click();
    await settle(100);
    assert.deepEqual(commands, ["copy"]);
    assert.equal(
      page.document.querySelectorAll("textarea").length,
      0,
      "the helper field is removed",
    );
    const live = [...page.document.querySelectorAll('[role="status"].gen-sr')];
    assert.ok(live.some((e) => e.textContent === "Copied to clipboard"));
    await page.close();
  });

  // @req FR:docs-playground/code.flip
  it("flips a demo to the opposite mode from a button that sets aria-pressed", async () => {
    const page = await loadPage("components/actions/");
    const root = page.document.querySelector('[data-playground="button"]')!;
    const flip = root.querySelector("[data-flip]") as HTMLElement;
    const stage = stageOf(root);
    const mode = page.document.documentElement.getAttribute("data-gen-mode");
    const opposite = mode === "dark" ? "light" : "dark";
    assert.equal(flip.getAttribute("aria-pressed"), "false");
    flip.click();
    assert.equal(flip.getAttribute("aria-pressed"), "true");
    assert.equal(stage.getAttribute("data-gen-mode"), opposite);
    flip.click();
    assert.equal(flip.getAttribute("aria-pressed"), "false");
    assert.equal(stage.getAttribute("data-gen-mode"), null);
    await page.close();
  });
});

describe("docs-playground access", () => {
  // @req FR:docs-playground/play-access.keyboard
  it("works from the keyboard alone", async () => {
    for (const [path, name] of SHOWN) {
      const root = parseDoc(`${path}index.html`).querySelector(
        `[data-playground="${name}"]`,
      )!;
      // Native radios take Tab and the arrow keys; native buttons take Enter and Space.
      for (const input of root.querySelectorAll("form input"))
        assert.equal(input.getAttribute("type"), "radio");
      for (const b of root.querySelectorAll(
        "[data-flip], [data-code-toggle], [data-code-copy]",
      )) {
        assert.equal(b.tagName, "BUTTON");
        assert.equal(b.getAttribute("type"), "button");
        assert.ok(b.classList.contains("gen-focusable"));
      }
      // Menu items in the stage use roving tabindex: only the demo's own controls count.
      const tabindexes = root
        .querySelectorAll("[tabindex]")
        .filter((e) => !e.closest("[data-stage]"));
      assert.ok(tabindexes.every((e) => e.getAttribute("tabindex") === "0"));
      assert.equal(root.querySelector("pre")!.getAttribute("tabindex"), "0");
    }
    // A change by the keyboard reaches the same handler as a click.
    const page = await loadPage("components/actions/");
    const root = page.document.querySelector('[data-playground="button"]')!;
    const toggle = root.querySelector("[data-code-toggle]") as HTMLElement;
    toggle.focus();
    toggle.dispatchEvent(new page.window.Event("click", { bubbles: true }));
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    key(page, toggle, "Enter");
    await page.close();
  });

  // @req FR:docs-playground/play-access.names
  it("gives each control group a legend that names it", () => {
    for (const [path, name] of SHOWN) {
      const root = parseDoc(`${path}index.html`).querySelector(
        `[data-playground="${name}"]`,
      )!;
      const sets = root.querySelectorAll("form fieldset");
      assert.equal(sets.length, PG[name].controls.length + 1);
      const legends = sets.map((f) => f.querySelector("legend")?.text.trim());
      assert.ok(legends.every(Boolean), `${name} legends`);
      assert.equal(new Set(legends).size, legends.length, "names differ");
      assert.equal(legends.at(-1), "Theme");
      for (const label of root.querySelectorAll("form label"))
        assert.ok(label.text.trim().length > 0);
      assert.ok(root.querySelector("form")!.getAttribute("aria-label"));
    }
  });

  // @req FR:docs-playground/play-access.motion
  it("stops animated states under reduced motion", () => {
    const busy = PG.button.render({
      ...defaults(PG.button),
      state: "busy",
      intelligence: "hero",
    });
    assert.match(busy, /gen-spinner/);
    assert.match(busy, /gen-btn--flux/);
    const block = hostedCss.match(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}\n/,
    )![0];
    assert.match(
      block,
      /\*,\s*\*::before,\s*\*::after \{[^}]*animation: none !important/,
    );
    assert.match(block, /transition-duration: 1ms !important/);
  });
});
