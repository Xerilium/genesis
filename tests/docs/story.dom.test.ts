// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { homeBody } from "./helpers.ts";

const flux = vi.hoisted(() => ({
  runs: [] as {
    set: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
  }[],
}));
vi.mock("../../docs/assets/flux.js", () => ({
  startFlux: () => {
    const f = { set: vi.fn(), pause: vi.fn() };
    flux.runs.push(f);
    return f;
  },
}));

const observers: { cb: IntersectionObserverCallback; seen: Element[] }[] = [];
const written: string[] = [];

const one = (s: string) => document.querySelector(s) as HTMLElement;
const all = (s: string) =>
  Array.from(document.querySelectorAll(s)) as HTMLElement[];
const pick = (name: string, value: string) => {
  const i = one(`input[name="${name}"][value="${value}"]`) as HTMLInputElement;
  i.checked = true;
  i.dispatchEvent(new Event("change", { bubbles: true }));
};
const tick = (ms = 60) => new Promise((r) => setTimeout(r, ms));

beforeAll(async () => {
  document.body.className = "st-home";
  document.body.innerHTML = homeBody();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      seen: Element[] = [];
      constructor(public cb: IntersectionObserverCallback) {
        observers.push(this);
      }
      observe(el: Element) {
        this.seen.push(el);
      }
      disconnect() {}
      unobserve() {}
    },
  );
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async (t: string) => void written.push(t) },
    configurable: true,
  });
  await import("../../docs/assets/story.js");
});

describe("home story behavior", () => {
  // @req FR:docs-story/story.pause
  it("pauses and resumes every animated visual from one button", () => {
    const btn = one("[data-pause]");
    btn.click();
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(document.body.classList.contains("is-paused")).toBe(true);
    for (const f of flux.runs) expect(f.pause).toHaveBeenLastCalledWith(true);
    btn.click();
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(document.body.classList.contains("is-paused")).toBe(false);
    for (const f of flux.runs) expect(f.pause).toHaveBeenLastCalledWith(false);
  });

  // @req FR:docs-story/story.reveal
  it("reveals a chapter when it enters the viewport", () => {
    const o = observers.find((x) => x.seen.length === 9)!;
    expect(o).toBeTruthy();
    const ch = one("#color");
    expect(ch.classList.contains("is-in")).toBe(false);
    o.cb(
      [
        {
          isIntersecting: true,
          target: ch,
        } as unknown as IntersectionObserverEntry,
      ],
      o as never,
    );
    expect(ch.classList.contains("is-in")).toBe(true);
  });

  // @req FR:docs-story/story.rail.mark
  it("marks the chapter in view in the rail", async () => {
    for (const c of all("[data-ch]")) {
      const hit = c.id === "type";
      c.getBoundingClientRect = () =>
        ({ top: hit ? 0 : 5000, bottom: hit ? 5000 : 6000 }) as DOMRect;
    }
    window.dispatchEvent(new Event("scroll"));
    await tick();
    const on = all(".st-rail__a").filter(
      (a) => a.getAttribute("aria-current") === "true",
    );
    expect(on.map((a) => a.dataset.rail)).toEqual(["type"]);
  });

  // @req FR:docs-story/story.chapters.foundations.color
  it("copies an accent value when a person presses its pillar", async () => {
    one(".st-pillar__b").click();
    await tick();
    expect(written.at(-1)).toMatch(/^#[0-9A-F]{6}$/i);
    expect(
      document.querySelector('[role="status"].gen-sr')!.textContent,
    ).toMatch(/Copied/);
  });

  // @req FR:docs-story/story.chapters.adopt.copy
  it("copies a snippet from its copy button", async () => {
    one('[data-copy="cd-css"]').click();
    await tick();
    expect(written.at(-1)).toContain("genesis.min.css");
    expect(one('[data-copy="cd-css"] .gen-btn__label').textContent).toBe(
      "Copied",
    );
  });

  // @req FR:docs-story/story.chapters.foundations.type
  it("changes the sample weight with the range control", () => {
    const r = one("[data-type-range]") as HTMLInputElement;
    r.value = "600";
    r.dispatchEvent(new Event("input", { bubbles: true }));
    expect(one("[data-type-w]").textContent).toBe("600");
    expect(one("[data-type]").style.getPropertyValue("--w")).toBe("600");
  });

  // @req FR:docs-story/story.chapters.foundations.geometry
  it("shows the 4px grid when the switch is on", () => {
    const g = one("[data-grid]") as HTMLInputElement;
    g.checked = true;
    g.dispatchEvent(new Event("change", { bubbles: true }));
    expect(one("[data-geo]").classList.contains("is-grid")).toBe(true);
    g.checked = false;
    g.dispatchEvent(new Event("change", { bubbles: true }));
    expect(one("[data-geo]").classList.contains("is-grid")).toBe(false);
  });

  // @req FR:docs-story/story.chapters.foundations.layering
  // @req FR:docs-story/embed.control
  it("switches the overlay between glass and solid in place", () => {
    pick("st-material", "solid");
    expect(one("[data-lay-top]").dataset.material).toBe("solid");
    expect(one("[data-lay-name]").textContent).toBe("solid");
    pick("st-material", "glass");
    expect(one("[data-lay-top]").dataset.material).toBe("glass");
  });

  // @req FR:docs-story/story.chapters.flux
  it("switches Flux between the Ambient and Living levels", () => {
    const motion = flux.runs[flux.runs.length - 1];
    pick("st-flux", "ambient");
    expect(motion.set).toHaveBeenLastCalledWith({ level: "ambient" });
    pick("st-flux", "living");
    expect(motion.set).toHaveBeenLastCalledWith({ level: "living" });
  });

  // @req FR:docs-story/story.chapters.intelligence
  it("switches the treatments to the working state in place", () => {
    expect(
      document.querySelector('#intelligence [aria-busy="true"]'),
    ).toBeNull();
    pick("st-state", "working");
    expect(all('#intelligence [aria-busy="true"]').length).toBeGreaterThan(0);
    expect(all("#intelligence .st-lvl")).toHaveLength(3);
  });

  // @req FR:docs-story/story.chapters.components.select
  it("shows the details of a request when a person selects it", () => {
    all("[data-req-list] .gen-row__title")[1].click();
    expect(one("[data-req-id]").textContent).toBe("REQ-1041");
    expect(one("[data-req-title]").textContent).toBe(
      "Approve vendor onboarding",
    );
    expect(all("[data-req-list] .gen-row.is-selected")).toHaveLength(1);
  });

  // @req FR:docs-story/story.chapters.components.decide
  it("shows a result message when a person approves or returns a request", () => {
    const [approve, ask] = all(".st-win__detail .gen-btn");
    approve.click();
    expect(one("[data-req-toast]").textContent).toMatch(/Request approved/);
    expect(one("[data-req-toast]").textContent).toContain("REQ-1041");
    ask.click();
    expect(one("[data-req-toast]").textContent).toMatch(/Changes requested/);
  });

  // @req FR:docs-story/story.chapters.adopt
  it("shows the chosen mode in the themes embed", () => {
    pick("st-theme", "contrast");
    expect(one("[data-theme-box]").getAttribute("data-gen-mode")).toBe(
      "contrast",
    );
    expect(one("[data-theme-name]").textContent).toBe(
      'data-gen-mode="contrast"',
    );
  });
});
