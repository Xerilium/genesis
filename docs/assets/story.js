/* Genesis home story: live set pieces, chapter rail, pause. */
import { embeds, flag, playgrounds } from "./playgrounds.mjs";
const toast = playgrounds.toast;
import { startFlux } from "./flux.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const body = document.body;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const checked = (name, scope = document) =>
  $(`input[name="${name}"]:checked`, scope)?.value;

const say = (() => {
  const el = document.createElement("div");
  el.className = "gen-sr";
  el.setAttribute("role", "status");
  document.body.appendChild(el);
  return (t) => {
    el.textContent = "";
    setTimeout(() => (el.textContent = t), 30);
  };
})();

const chapters = $$("[data-ch]");
const fluxes = [];
let motionFlux = null;

/* ---------- Flux ---------- */
const mk = (sel, opts) => {
  const c = $(sel);
  if (!c) return null;
  const f = startFlux(c, opts);
  fluxes.push(f);
  return f;
};

function initFlux() {
  const heroFlux = mk('[data-flux="hero"]', {
    count: 7,
    alpha: 0.55,
    scale: 0.3,
    speed: 0.7,
    amp: 1,
  });
  const heroAlpha = () =>
    heroFlux?.set({
      alpha:
        document.documentElement.getAttribute("data-gen-mode") === "light"
          ? 0.28
          : 0.55,
    });
  new MutationObserver(heroAlpha).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-gen-mode"],
  });
  heroAlpha();
  mk('[data-flux="layer"]', { count: 4, alpha: 0.5, scale: 0.3, speed: 0.6 });
  motionFlux = mk('[data-flux="motion"]', {
    count: 8,
    alpha: 0.7,
    scale: 0.35,
    speed: 0.9,
    amp: 1.2,
    level: "living",
  });
}

/** @req FR:docs-site/story.pause */
function initPause() {
  const pause = $("[data-pause]");
  pause?.addEventListener("click", () => {
    const on = pause.getAttribute("aria-pressed") !== "true";
    pause.setAttribute("aria-pressed", String(on));
    body.classList.toggle("is-paused", on);
    fluxes.forEach((f) => f.pause(on));
    say(on ? "Motion paused" : "Motion resumed");
  });
}

/** @req FR:docs-site/story.reveal */
function initReveal() {
  const reveal = new IntersectionObserver(
    (entries) =>
      entries.forEach(
        (e) => e.isIntersecting && e.target.classList.add("is-in"),
      ),
    { rootMargin: "0px 0px -8% 0px" },
  );
  chapters.forEach((c) => reveal.observe(c));
}

/** @req FR:docs-site/story.rail.mark */
function initRail() {
  const links = $$(".st-rail__a");
  const mark = () => {
    const mid = innerHeight * 0.45;
    let on = null;
    for (const c of chapters) {
      const r = c.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) on = c.id;
    }
    links.forEach((a) => {
      const hit = a.dataset.rail === on;
      a.classList.toggle("is-on", hit);
      if (hit) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", () => requestAnimationFrame(mark), {
    passive: true,
  });
  mark();
}

/**
 * Vision: lines light up as they cross the middle. Skipped under reduced motion.
 * @req FR:docs-site/story.reveal.motion
 */
function initScrub() {
  const lines = $$("[data-scrub] li");
  if (!lines.length || reduce.matches) return;
  const tick = () => {
    const mid = innerHeight * 0.55;
    lines.forEach((li) => {
      const r = li.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid) / (innerHeight * 0.45);
      li.style.setProperty("--p", Math.max(0.35, 1 - d * 0.65).toFixed(2));
    });
  };
  addEventListener("scroll", () => requestAnimationFrame(tick), {
    passive: true,
  });
  tick();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

/**
 * @req FR:docs-site/story.chapters.adopt.copy, FR:docs-site/story.chapters.foundations.color
 */
function initCopy() {
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest("[data-copy], [data-copy-text]");
    if (!t) return;
    const text =
      t.dataset.copyText ??
      document.getElementById(t.dataset.copy)?.textContent ??
      "";
    if (!(await copy(text))) return;
    say(`Copied ${t.dataset.copyText ?? "code"}`);
    const l = $(".gen-btn__label", t);
    t.classList.add("is-copied");
    if (l) l.textContent = "Copied";
    setTimeout(() => {
      t.classList.remove("is-copied");
      if (l) l.textContent = "Copy";
    }, 1400);
  });
}

/** @req FR:docs-site/story.chapters.foundations.type */
function initType() {
  const type = $("[data-type]");
  type?.addEventListener("input", (ev) => {
    if (!ev.target.matches("[data-type-range]")) return;
    type.style.setProperty("--w", ev.target.value);
    $("[data-type-w]", type).textContent = ev.target.value;
  });
}

/** @req FR:docs-site/story.chapters.foundations.geometry */
function initGeometry() {
  const geo = $("[data-geo]");
  $("[data-grid]", geo)?.addEventListener("change", (ev) =>
    geo.classList.toggle("is-grid", ev.target.checked),
  );
}

/**
 * @req FR:docs-site/story.chapters.foundations.layering, FR:docs-playground/embed.control, FR:docs-playground/embed.motion
 */
function initLayering() {
  const lay = $('[data-embed="layering"]');
  if (!lay) return;
  const top = $("[data-lay-top]", lay);
  lay.addEventListener("change", () => {
    const m = checked("st-material", lay);
    top.dataset.material = m;
    $("[data-lay-name]", lay).textContent = m;
  });
  const stack = $("[data-lay-stack]", lay);
  lay.addEventListener("pointermove", (ev) => {
    if (reduce.matches) return;
    const r = lay.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    stack.style.setProperty("--ry", `${(x * 14).toFixed(1)}deg`);
    stack.style.setProperty("--rx", `${(-y * 10).toFixed(1)}deg`);
  });
  lay.addEventListener("pointerleave", () => {
    stack.style.setProperty("--ry", "0deg");
    stack.style.setProperty("--rx", "0deg");
  });
}

/**
 * @req FR:docs-site/story.chapters.flux, FR:docs-playground/embed.control
 */
function initMotion() {
  const mo = $('[data-embed="flux"]');
  mo?.addEventListener("change", () => {
    motionFlux?.set({ level: checked("st-flux", mo) });
    say(`Flux ${checked("st-flux", mo)}`);
  });
}

/**
 * @req FR:docs-site/story.chapters.intelligence, FR:docs-playground/embed.control
 */
function initIntelligence() {
  const intel = $('[data-embed="intelligence"]');
  intel?.addEventListener("change", () => {
    $("[data-embed-stage]", intel).innerHTML = embeds.intelligence.render({
      state: checked("st-state", intel),
    });
  });
}

/**
 * @req FR:docs-site/story.chapters.components.select, FR:docs-site/story.chapters.components.decide, FR:docs-playground/embed.control
 */
function initWorkflow() {
  const wf = $('[data-embed="workflow"]');
  if (!wf) return;
  const stage = $("[data-embed-stage]", wf);
  wf.addEventListener("change", (ev) => {
    if (!ev.target.matches('input[name="st-intel"]')) return;
    stage.innerHTML = embeds.workflow.render({
      intel: checked("st-intel", wf),
    });
  });
  const tick = $(".gen-row__check", stage).innerHTML;
  const pick = (row) => {
    $$(".gen-row", stage).forEach((r) => {
      const on = r === row;
      r.classList.toggle("is-selected", on);
      $(".gen-row__check", r).innerHTML = on ? tick : "";
      const a = $(".gen-row__title", r);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    const title = $(".gen-row__title", row).childNodes[0].textContent;
    $("[data-req-id]", stage).textContent = row.dataset.req;
    $("[data-req-title]", stage).textContent = title;
    $("[data-req-flag]", stage).innerHTML = flag.render({
      kind: row.dataset.kind,
      size: "default",
      emphasis: "default",
    });
    say(`${row.dataset.req} selected`);
  };
  stage.addEventListener("click", (ev) => {
    const a = ev.target.closest(".gen-row__title");
    if (a) {
      ev.preventDefault();
      return pick(a.closest(".gen-row"));
    }
    const b = ev.target.closest(".st-win__detail .gen-btn");
    if (!b) return;
    const id = $("[data-req-id]", stage).textContent;
    const approve = /Approve/.test(b.textContent);
    $("[data-req-toast]", stage).innerHTML = toast
      .render({ kind: approve ? "success" : "warning", action: "none" })
      .replace(
        /<p class="gen-toast__title">[^<]*/,
        `<p class="gen-toast__title">${approve ? "Request approved" : "Changes requested"}`,
      )
      .replace(
        /<p class="gen-toast__text">[^<]*/,
        `<p class="gen-toast__text">${id} ${approve ? "moved to Approved." : "returned to its author."}`,
      );
    $("[data-req-flag]", stage).innerHTML = flag.render({
      kind: approve ? "success" : "warning",
      size: "default",
      emphasis: "default",
    });
  });
}

/**
 * @req FR:docs-site/story.chapters.adopt, FR:docs-playground/embed.control
 */
function initThemes() {
  const th = $('[data-embed="themes"]');
  th?.addEventListener("change", () => {
    const m = checked("st-theme", th);
    $("[data-theme-box]", th).setAttribute("data-gen-mode", m);
    $("[data-theme-name]", th).textContent = `data-gen-mode="${m}"`;
  });
}

initFlux();
initPause();
initReveal();
initRail();
initScrub();
initCopy();
initType();
initGeometry();
initLayering();
initMotion();
initIntelligence();
initWorkflow();
initThemes();
