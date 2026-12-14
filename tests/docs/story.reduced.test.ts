// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { homeBody } from "./helpers.ts";

vi.mock("../../docs/assets/flux.js", () => ({
  startFlux: () => ({ set() {}, pause() {} }),
}));

beforeAll(async () => {
  document.body.className = "st-home";
  document.body.innerHTML = homeBody();
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  await import("../../docs/assets/story.js");
});

describe("home story under reduced motion", () => {
  // @req FR:docs-site/story.reveal.motion
  it("leaves the vision lines still", () => {
    window.dispatchEvent(new Event("scroll"));
    for (const li of document.querySelectorAll<HTMLElement>("[data-scrub] li"))
      expect(li.style.getPropertyValue("--p")).toBe("");
  });

  // @req FR:docs-playground/embed.motion
  it("keeps the layering embed still when the pointer moves", () => {
    const stack = document.querySelector<HTMLElement>("[data-lay-stack]")!;
    document.querySelector('[data-embed="layering"]')!.dispatchEvent(
      new MouseEvent("pointermove", {
        clientX: 40,
        clientY: 40,
        bubbles: true,
      }),
    );
    expect(stack.style.getPropertyValue("--ry")).toBe("");
  });
});
