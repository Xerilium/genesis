/* Genesis site behavior: live demos, tabs, visualizers, search. */
import { playgrounds, format, highlight } from "./playgrounds.mjs";
import { startFlux } from "./flux.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const mode = () => root.getAttribute("data-gen-mode") || "dark";
const checked = (name, scope = document) => {
  const el = $(`input[name="${name}"]:checked`, scope);
  return el ? el.value : "";
};
const live = document.createElement("div");
live.className = "gen-sr";
live.setAttribute("role", "status");
document.body.appendChild(live);
// @req FR:docs-playground/code.copy.status
const say = (t) => {
  live.textContent = "";
  setTimeout(() => (live.textContent = t), 30);
};
// @req FR:docs-site/browse.access.motion
const reduceMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Playgrounds ---------- */
// @req FR:docs-playground/controls.blocked
// @req FR:docs-playground/controls.blocked.note
function applyBlocked(pg, form, off) {
  pg.controls.forEach((c) => {
    const set = $(`[data-control="${c.id}"]`, form);
    const note = $("[data-note]", set);
    $$("input", set).forEach((i) => (i.disabled = Boolean(off[c.id])));
    note.hidden = !off[c.id];
    note.textContent = off[c.id] || "";
  });
}
// @req FR:docs-playground/controls.theme
function applyTheme(key, form, el, stage) {
  const th = checked(`${key}-theme`, form);
  if (th && th !== "auto") stage.setAttribute("data-gen-mode", th);
  else if ($("[data-flip][aria-pressed=true]", el)) syncFlips();
  else stage.removeAttribute("data-gen-mode");
}
// @req FR:docs-playground/play.@attr
function bindPlayground(el) {
  const key = el.dataset.playground;
  const pg = playgrounds[key];
  const form = $("form", el);
  const stage = $("[data-stage]", el);
  const code = $("pre code", el);
  const read = () => {
    const s = {};
    pg.controls.forEach(
      (c) => (s[c.id] = checked(`${key}-${c.id}`, form) || c.value),
    );
    return s;
  };
  // @req FR:docs-playground/play.update
  const update = () => {
    const s = read();
    applyBlocked(pg, form, pg.disabled(s));
    const html = pg.render(s);
    stage.innerHTML = html;
    code.innerHTML = highlight(format(html));
    applyTheme(key, form, el, stage);
  };
  form.addEventListener("change", update);
}
$$("[data-playground]").forEach(bindPlayground);

/* ---------- Code view, copy, flip ---------- */
// @req FR:docs-playground/code.copy.fallback
function selectCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (err) {}
  ta.remove();
  return ok;
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return selectCopy(text);
  }
}
// @req FR:docs-playground/code.view.toggle
function toggleCode(t) {
  const pre = document.getElementById(t.getAttribute("aria-controls"));
  const open = t.getAttribute("aria-expanded") === "true";
  t.setAttribute("aria-expanded", String(!open));
  pre.hidden = open;
  $(".gen-btn__label", t).textContent = open ? "Code" : "Hide code";
}
// @req FR:docs-playground/code.copy
async function copyCode(c) {
  const ok = await copyText(
    document.getElementById(c.dataset.codeCopy).textContent,
  );
  const label = $(".gen-btn__label", c);
  const prev = label.textContent;
  label.textContent = ok ? "Copied" : "Copy failed";
  say(ok ? "Copied to clipboard" : "Copy failed");
  setTimeout(() => (label.textContent = prev), 1600);
}
// @req FR:docs-playground/code.flip
function toggleFlip(f) {
  f.setAttribute(
    "aria-pressed",
    String(f.getAttribute("aria-pressed") !== "true"),
  );
  syncFlips();
}
// @req FR:docs-playground/code.flip
function syncFlips() {
  const opposite = mode() === "dark" ? "light" : "dark";
  $$("[data-flip]").forEach((b) => {
    const card = b.closest(".gen-doc-variant, .gen-doc-play");
    const stage = $(".gen-doc-stage", card);
    if (b.getAttribute("aria-pressed") === "true")
      stage.setAttribute("data-gen-mode", opposite);
    else if (
      !(
        card.matches(".gen-doc-play") &&
        checked(`${card.dataset.playground}-theme`, card) !== "auto" &&
        checked(`${card.dataset.playground}-theme`, card)
      )
    )
      stage.removeAttribute("data-gen-mode");
  });
}
new MutationObserver(syncFlips).observe(root, {
  attributes: true,
  attributeFilter: ["data-gen-mode"],
});

document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-code-toggle]");
  if (t) return toggleCode(t);
  const c = ev.target.closest("[data-code-copy]");
  if (c) return copyCode(c);
  const f = ev.target.closest("[data-flip]");
  if (f) return toggleFlip(f);
  const cp = ev.target.closest("[data-copy], [data-copy-var]");
  if (cp) {
    const v =
      cp.dataset.copy ||
      $(".gen-doc-role__v", cp)?.textContent ||
      getComputedStyle(cp.closest("[data-gen-mode]"))
        .getPropertyValue(cp.dataset.copyVar)
        .trim();
    const ok = await copyText(v);
    const hint = $(".gen-doc-tile__hint", cp);
    if (hint) {
      hint.textContent = ok ? "Copied" : "Failed";
      cp.classList.add("is-copied");
      setTimeout(() => {
        hint.textContent = "Copy";
        cp.classList.remove("is-copied");
      }, 1400);
    }
    say(ok ? `Copied ${v}` : "Copy failed");
  }
});

/* ---------- Tabs ---------- */
$$("[data-tabs]").forEach((tabs) => {
  const list = $("[role=tablist]", tabs);
  const btns = $$("[role=tab]", list);
  const panels = btns.map((b) =>
    document.getElementById(b.getAttribute("aria-controls")),
  );
  const select = (i, focus = false, hash = true) => {
    btns.forEach((b, n) => {
      b.setAttribute("aria-selected", String(n === i));
      b.tabIndex = n === i ? 0 : -1;
      panels[n].hidden = n !== i;
    });
    if (focus) btns[i].focus();
    if (hash) history.replaceState(null, "", "#" + btns[i].id);
    $$(".gen-doc-toc a").forEach((a) =>
      a.getAttribute("href") === "#" + btns[i].id
        ? a.setAttribute("aria-current", "true")
        : a.removeAttribute("aria-current"),
    );
    document.dispatchEvent(new CustomEvent("gen:shown", { detail: panels[i] }));
  };
  btns.forEach((b, i) => b.addEventListener("click", () => select(i)));
  // @req FR:docs-site/browse.access.keyboard
  list.addEventListener("keydown", (ev) => {
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const k = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: btns.length - 1,
    }[ev.key];
    if (k === undefined) return;
    ev.preventDefault();
    select((k + btns.length) % btns.length, true);
  });
  const fromHash = () => {
    const i = btns.findIndex((b) => "#" + b.id === location.hash);
    return i;
  };
  select(Math.max(0, fromHash()), false, false);
  addEventListener("hashchange", () => {
    const i = fromHash();
    if (i >= 0) select(i, false, false);
  });
  $$(".gen-doc-toc a").forEach((a) =>
    a.addEventListener("click", (ev) => {
      const i = btns.findIndex((b) => "#" + b.id === a.getAttribute("href"));
      if (i >= 0) {
        ev.preventDefault();
        select(i);
        list.scrollIntoView({ block: "start" });
      }
    }),
  );
});

/* ---------- Navigation (small screens) ---------- */
// @req FR:docs-site/browse.nav.small
function bindMenu(menu, nav) {
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menu.setAttribute("aria-expanded", String(open));
    if (open) $("a", nav).focus();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      menu.setAttribute("aria-expanded", "false");
      menu.focus();
    }
  });
}
const menu = $(".gen-doc-menu");
const nav = $("#site-nav");
if (menu && nav) bindMenu(menu, nav);

/* ---------- Current section in "On this page" ---------- */
const tocLinks = $$(".gen-doc-toc a").filter(
  (a) => !$$("[data-tabs]").length || !a.hash.startsWith("#tab-"),
);
if (tocLinks.length && "IntersectionObserver" in window) {
  const map = new Map(tocLinks.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((a) => a.removeAttribute("aria-current"));
          map.get(e.target.id)?.setAttribute("aria-current", "true");
        }
      });
    },
    { rootMargin: "-72px 0px -70% 0px" },
  );
  map.forEach((_a, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

/* ---------- Anatomy ---------- */
$$("[data-anatomy]").forEach((box) => {
  const stage = $("[data-anatomy-stage]", box);
  const parts = $$("[data-part]", box);
  const place = () => {
    $$(".gen-doc-badge", stage).forEach((b) => b.remove());
    const sr = stage.getBoundingClientRect();
    if (!sr.width) return;
    parts.forEach((p, i) => {
      const el = stage.querySelector(p.dataset.part);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const b = document.createElement("span");
      b.className = "gen-doc-badge";
      b.setAttribute("aria-hidden", "true");
      b.dataset.n = p.dataset.n;
      b.textContent = p.dataset.n;
      let x = r.left - sr.left + r.width / 2 - 9;
      let y = i % 2 ? r.top - sr.top - 26 : r.bottom - sr.top + 8;
      if (i === 0) {
        x = r.left - sr.left - 28;
        y = r.top - sr.top + r.height / 2 - 9;
      }
      b.style.insetInlineStart = Math.max(2, x) + "px";
      b.style.insetBlockStart = Math.max(2, y) + "px";
      stage.appendChild(b);
    });
  };
  const hl = (p, on) => {
    $$(".gen-doc-hl", stage).forEach((e) => e.classList.remove("gen-doc-hl"));
    $$(".gen-doc-badge.is-on", stage).forEach((e) =>
      e.classList.remove("is-on"),
    );
    if (!on) return;
    stage.querySelector(p.dataset.part)?.classList.add("gen-doc-hl");
    stage
      .querySelector(`.gen-doc-badge[data-n="${p.dataset.n}"]`)
      ?.classList.add("is-on");
  };
  parts.forEach((p) => {
    ["mouseenter", "focus"].forEach((e) =>
      p.addEventListener(e, () => hl(p, true)),
    );
    ["mouseleave", "blur"].forEach((e) =>
      p.addEventListener(e, () => hl(p, false)),
    );
  });
  place();
  addEventListener("resize", place);
  document.addEventListener("gen:shown", () => setTimeout(place, 30));
  document.fonts && document.fonts.ready.then(place);
  new MutationObserver(() => setTimeout(place, 50)).observe(root, {
    attributes: true,
    attributeFilter: ["data-gen-mode"],
  });
});

/* ---------- Search ---------- */
const dlg = $("#search-dlg");
if (dlg && dlg.showModal) {
  const q = $("#search-q");
  const list = $("#search-results");
  const status = $("#search-status");
  const base = new URL("../", import.meta.url).href;
  let data = null;
  const load = () =>
    data
      ? Promise.resolve(data)
      : fetch(base + "assets/search.json")
          .then((r) => r.json())
          .then((d) => (data = d));
  let active = -1;
  const items = () => $$("[role=option]", list);
  const mark = (i) => {
    const o = items();
    active = (i + o.length) % (o.length || 1);
    o.forEach((e, n) => e.setAttribute("aria-selected", String(n === active)));
    if (o[active]) {
      q.setAttribute("aria-activedescendant", o[active].id);
      o[active].scrollIntoView({ block: "nearest" });
    }
  };
  const esc = (s) =>
    s.replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  // @req FR:docs-site/browse.search.status
  const setStatus = (text) => (status.textContent = text);
  // @req FR:docs-site/browse.search.results
  const run = async () => {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const d = await load();
    if (!terms.length) {
      list.innerHTML = "";
      setStatus("Type to search. Arrow keys move, Enter opens, Escape closes.");
      q.setAttribute("aria-expanded", "false");
      return;
    }
    const scored = d
      .map((e) => {
        const title = (e.t + " " + e.h).toLowerCase();
        const body = e.x.toLowerCase();
        let sc = 0;
        for (const t of terms) {
          if (title.includes(t))
            sc += 10 + (e.h.toLowerCase().startsWith(t) ? 5 : 0);
          else if (body.includes(t)) sc += 1;
          else return null;
        }
        return { e, sc };
      })
      .filter(Boolean)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 12);
    list.innerHTML = scored
      .map(({ e }, i) => {
        const at = e.x.toLowerCase().indexOf(terms[0]);
        const snip = e.x.slice(
          Math.max(0, at - 30),
          Math.max(0, at - 30) + 110,
        );
        return `<li role="option" id="sr-${i}" aria-selected="false" data-href="${base}${e.u}"><span class="gen-doc-sr__t">${esc(e.h || e.t)}</span><span class="gen-doc-sr__g">${esc(e.g)}${e.h ? " / " + esc(e.t) : ""}</span><span class="gen-doc-sr__x">${esc(snip)}</span></li>`;
      })
      .join("");
    q.setAttribute("aria-expanded", String(scored.length > 0));
    setStatus(scored.length ? `${scored.length} results` : "No results.");
    mark(0);
  };
  // @req FR:docs-site/browse.search
  const open = () => {
    if (!dlg.open) dlg.showModal();
    q.focus();
    q.select();
    load();
  };
  document.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-search-open]")) open();
    else if (ev.target === dlg) dlg.close();
    const o = ev.target.closest("#search-results [role=option]");
    if (o) location.href = o.dataset.href;
  });
  // @req FR:docs-site/browse.search
  document.addEventListener("keydown", (ev) => {
    if (
      (ev.key === "k" && (ev.metaKey || ev.ctrlKey)) ||
      (ev.key === "/" &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) &&
        !dlg.open)
    ) {
      ev.preventDefault();
      open();
    }
  });
  q.addEventListener("input", run);
  // @req FR:docs-site/browse.search.keys
  q.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") dlg.close();
    else if (ev.key === "ArrowDown") (ev.preventDefault(), mark(active + 1));
    else if (ev.key === "ArrowUp") (ev.preventDefault(), mark(active - 1));
    else if (ev.key === "Enter") {
      const o = items()[active];
      if (o) location.href = o.dataset.href;
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform))
    $$(".gen-doc-search__k").forEach((k) => (k.textContent = "⌘K"));
}

/* ---------- Landing: hero Flux and live cluster ---------- */
const heroFlux = $('[data-flux="hero"]');
if (heroFlux)
  startFlux(heroFlux, {
    count: 6,
    alpha: 0.5,
    scale: 0.28,
    speed: 0.7,
    amp: 1,
  });
const miniFlux = $('[data-flux="mini"]');
if (miniFlux)
  startFlux(miniFlux, { count: 4, alpha: 0.6, scale: 0.5, speed: 0.8 });
const cluster = $("[data-cluster]");
if (cluster) {
  const render = () => {
    const lvl = checked("cl-int", cluster);
    const intel = lvl === "none" ? "none" : "contextual";
    const prog = lvl === "active";
    $('[data-live="button"]', cluster).innerHTML =
      playgrounds.button.render({
        importance: "primary",
        intent: "default",
        intelligence: intel,
        size: "medium",
        presentation: "default",
        state: prog ? "busy" : "resting",
      }) +
      playgrounds.button.render({
        importance: "secondary",
        intent: "default",
        intelligence: intel,
        size: "medium",
        presentation: "default",
        state: "resting",
      });
    $('[data-live="input"]', cluster).innerHTML = playgrounds.input
      .render({
        state: "filled",
        validation: "default",
        intelligence: intel,
        format: "text",
      })
      .replace(/pg-input/g, "cl-input");
    $('[data-live="toast"]', cluster).innerHTML = playgrounds.toast.render({
      kind: lvl === "none" ? "info" : "ai",
      action: "none",
    });
  };
  cluster.addEventListener("change", render);
  render();
}

/* ---------- Color ---------- */
function toHex(v) {
  v = (v || "").trim();
  if (/^#[0-9a-f]{3}$/i.test(v))
    v =
      "#" +
      v
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("");
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null;
}
function lum(h) {
  const c = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((x) =>
      x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4),
    );
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const OK =
  '<svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8m6-7a7 7 0 1 0 0 14A7 7 0 0 0 8 1m2.85 5.85a.5.5 0 0 0-.7-.7l-2.9 2.9-1.4-1.4a.5.5 0 1 0-.7.7L6.9 10.1c.2.2.5.2.7 0z"/></svg>';
const NO =
  '<svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1m0 1a6 6 0 1 0 0 12A6 6 0 0 0 8 2m2.35 3.65a.5.5 0 0 0-.7 0L8 7.29 6.35 5.65a.5.5 0 1 0-.7.7L7.29 8 5.65 9.65a.5.5 0 0 0 .7.7L8 8.71l1.65 1.64a.5.5 0 0 0 .7-.7L8.71 8l1.64-1.65a.5.5 0 0 0 0-.7"/></svg>';
const badge = (label, pass) =>
  `<span class="gen-flag gen-flag--compact ${pass ? "gen-flag--success" : "gen-flag--danger"}">${pass ? OK : NO}<span class="gen-flag__label">${label} ${pass ? "pass" : "fail"}</span></span>`;
const colorViz = $('[data-viz="color"]');
if (colorViz) {
  const readouts = () => {
    $$(".gen-doc-duo__p", colorViz).forEach((p) => {
      const cs = getComputedStyle(p);
      $$("[data-copy-var]", p).forEach((b) => {
        const v = cs.getPropertyValue(b.dataset.copyVar).trim();
        $(".gen-doc-role__v", b).textContent = toHex(v) || v;
      });
      $$("[data-contrast]", p).forEach((li) => {
        const f = toHex(cs.getPropertyValue(li.dataset.fg));
        const b = toHex(cs.getPropertyValue(li.dataset.bg));
        const out = $("[data-ratio]", li);
        const aa = $("[data-aa]", li);
        if (!f || !b) {
          out.textContent = "n/a";
          aa.textContent = "";
          return;
        }
        const r = ratio(f, b);
        out.textContent = r.toFixed(1) + ":1";
        aa.className =
          "gen-flag gen-flag--compact gen-doc-aa " +
          (r >= 4.5 ? "is-pass" : "is-fail");
        aa.innerHTML =
          (r >= 4.5 ? OK : NO) +
          `<span class="gen-flag__label">AA ${r >= 4.5 ? "pass" : "fail"}</span>`;
      });
    });
  };
  readouts();
  document.fonts && document.fonts.ready.then(readouts);
  const fg = $("#cc-fg");
  const bg = $("#cc-bg");
  const check = () => {
    const f = toHex(fg.value);
    const b = toHex(bg.value);
    if (!f || !b) {
      $("#cc-ratio").textContent = "Enter two hex colors";
      $("#cc-badges").innerHTML = "";
      return;
    }
    const r = ratio(f, b);
    $("#cc-sample").style.cssText = `color:${f};background:${b}`;
    $("#cc-ratio").textContent = r.toFixed(2) + ":1";
    $("#cc-badges").innerHTML = [
      badge("AA text", r >= 4.5),
      badge("AA large", r >= 3),
      badge("AAA text", r >= 7),
    ].join(" ");
  };
  fg.addEventListener("input", check);
  bg.addEventListener("input", check);
  check();
}

/* ---------- Typography ---------- */
const typeViz = $('[data-viz="typography"]');
if (typeViz) {
  const text = $("#tp-text");
  const w = $("#tp-w");
  const s = $("#tp-s");
  const out = $("#tp-out");
  const warn = $("#tp-warn");
  const upd = () => {
    const wt = +w.value;
    const sz = +s.value;
    const mono = checked("tp-fam", typeViz) === "mono";
    $("#tp-wv").textContent = wt;
    $("#tp-sv").textContent = sz + "px";
    out.textContent = text.value || "Engineered precision";
    out.style.cssText = `font-weight:${wt};font-size:${sz}px;font-family:${mono ? "var(--gen-font-family-data)" : "var(--gen-font-family-text)"}`;
    $$("[data-tp-bind]", typeViz).forEach(
      (e) => (e.textContent = text.value || "Engineered precision"),
    );
    warn.textContent =
      wt < 300 && sz < 32
        ? "Weight 200 is for text of 32px or larger. Below 32px, use 300 or heavier."
        : wt < 300 && mode() === "light"
          ? "In light mode, display text uses weight 300 or heavier."
          : "";
  };
  typeViz.addEventListener("input", upd);
  typeViz.addEventListener("change", upd);
  new MutationObserver(upd).observe(root, {
    attributes: true,
    attributeFilter: ["data-gen-mode"],
  });
  upd();
}

/* ---------- Geometry ---------- */
const geoViz = $('[data-viz="geometry"]');
if (geoViz) {
  const stage = $("#rad-stage");
  const roles = JSON.parse(stage.dataset.roles);
  const ctl = $("#rad-ctl");
  const setRad = () => {
    const v = checked("rad", geoViz);
    const px = v === "full" ? "9999px" : v + "px";
    stage.style.setProperty("--r", px);
    $("#rad-role").textContent =
      `${v === "full" ? "Full" : v + "px"}: ${roles[v] || roles[v === "full" ? "Full" : v] || ""}`;
    ctl.innerHTML =
      v === "full"
        ? '<span class="gen-pill gen-pill--applied"><button class="gen-pill__edit gen-focusable"><span class="gen-pill__field">Status:</span> <span>Open</span></button></span><span class="gen-hint">Full radius is for radios, toggles, and filter pills. Buttons and fields keep 4px.</span>'
        : playgrounds.button.render({
            importance: "primary",
            intent: "default",
            intelligence: "none",
            size: "medium",
            presentation: "default",
            state: "resting",
          }) +
          playgrounds.button.render({
            importance: "secondary",
            intent: "default",
            intelligence: "none",
            size: "medium",
            presentation: "default",
            state: "resting",
          }) +
          playgrounds.input
            .render({
              state: "resting",
              validation: "default",
              intelligence: "none",
              format: "text",
            })
            .replace(/pg-input/g, "rad-input");
  };
  geoViz.addEventListener("change", (e) => e.target.name === "rad" && setRad());
  setRad();
  const gw = $("#gw");
  const gh = $("#gh");
  const gg = $("#gg");
  const upd = () => {
    const W = +gw.value;
    const H = +gh.value;
    const G = +gg.value;
    $("#gw-v").textContent = W + "px";
    $("#gh-v").textContent = H + "px";
    $("#gg-v").textContent = G + "px";
    ["#gv-a", "#gv-b"].forEach((id) => {
      $(id).style.inlineSize = W + "px";
      $(id).style.blockSize = H + "px";
    });
    $(".gen-doc-gridv__row").style.gap = G + "px";
    $("#gv-read").textContent =
      `W ${W}px = ${W / 4} × 4px   H ${H}px = ${H / 4} × 4px   Gap ${G}px = ${G / 4} × 4px`;
  };
  [gw, gh, gg].forEach((e) => e.addEventListener("input", upd));
  upd();
}

/* ---------- Layering ---------- */
const layViz = $('[data-viz="layering"]');
if (layViz) {
  const menuEl = $("#lay-menu");
  const float = $("#lay-float");
  const upd = () => {
    const m = checked("lay-m", layViz);
    const e = checked("lay-e", layViz);
    menuEl.classList.toggle("gen-menu--glass", m === "glass");
    menuEl.style.boxShadow =
      e === "0" ? "none" : `var(--gen-shape-elevation-${e})`;
    float.style.transform = `translateX(-50%) translateY(${e === "0" ? 8 : e === "1" ? 4 : 0}px)`;
    say(`${m} material at elevation L${e}`);
  };
  layViz.addEventListener(
    "change",
    (ev) => /^lay-/.test(ev.target.name) && upd(),
  );
  upd();
}

/* ---------- Motion and Flux ---------- */
const motionViz = $('[data-viz="motion"]');
if (motionViz) {
  const bez = {
    out: [0, 0, 0.2, 1],
    in: [0.4, 0, 1, 1],
    "in-out": [0.4, 0, 0.2, 1],
    linear: [0, 0, 1, 1],
  };
  const dots = $$("[data-d]", motionViz);
  let end = false;
  const curve = () => {
    const e = checked("mo-e", motionViz);
    const [a, b, c, d] = bez[e];
    $("#mo-path").setAttribute(
      "d",
      `M0 100 C${a * 100} ${100 - b * 100}, ${c * 100} ${100 - d * 100}, 100 0`,
    );
    $("#mo-curve-l").textContent =
      e === "linear" ? "linear" : `cubic-bezier(${bez[e].join(", ")})`;
  };
  const play = () => {
    const e = checked("mo-e", motionViz);
    const reduced = $("#mo-reduce").checked || reduceMotion();
    end = !end;
    dots.forEach((d) => {
      const track = d.parentElement;
      d.style.transition = reduced
        ? "none"
        : `transform var(--gen-motion-duration-${d.dataset.d}) var(--gen-motion-easing-${e})`;
      d.style.transform = end
        ? `translateX(${track.clientWidth - 24}px)`
        : "translateX(0)";
    });
    say(
      reduced ? "Reduced motion: positions change without movement" : "Playing",
    );
  };
  $("#mo-play").addEventListener("click", play);
  motionViz.addEventListener(
    "change",
    (e) => e.target.name === "mo-e" && curve(),
  );
  curve();
  const card = $('[data-flux="card"]', motionViz);
  const fl = startFlux(card, {
    count: 5,
    alpha: 0.5,
    scale: 0.4,
    speed: 1,
    amp: 1,
  });
  const levels = {
    compact: { level: "ambient", count: 2, alpha: 0.55, amp: 0.5, speed: 0.8 },
    action: { level: "living", count: 3, alpha: 0.5, amp: 0.7, speed: 0.9 },
    surface: { level: "living", count: 5, alpha: 0.5, amp: 1, speed: 1 },
    hero: { level: "living", count: 8, alpha: 0.6, amp: 1.25, speed: 1.1 },
  };
  motionViz.addEventListener(
    "change",
    (e) => e.target.name === "fx-i" && fl.set(levels[e.target.value]),
  );
  const pause = $("#fx-pause");
  pause.addEventListener("click", () => {
    const on = pause.getAttribute("aria-pressed") !== "true";
    pause.setAttribute("aria-pressed", String(on));
    $(".gen-btn__label", pause).textContent = on ? "Resume" : "Settle";
    $(".gen-doc-flux", motionViz).classList.toggle("is-settled", on);
    fl.pause(on);
  });
}

/* ---------- Composition ---------- */
const compViz = $('[data-viz="composition"]');
if (compViz) {
  compViz.addEventListener("change", (ev) => {
    if (ev.target.name !== "pat") return;
    $$("[data-pat]", compViz).forEach(
      (p) => (p.hidden = p.dataset.pat !== ev.target.value),
    );
  });
}
