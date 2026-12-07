/* Genesis site behavior: live demos, code view, navigation, and value readouts. */
import { playgrounds, format, highlight } from "./playgrounds.mjs";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- Playgrounds ---------- */
$$("[data-playground]").forEach((root) => {
  const pg = playgrounds[root.dataset.playground];
  const form = $("form", root);
  const stage = $("[data-stage]", root);
  const code = $("pre code", root);
  const read = () => {
    const s = {};
    pg.controls.forEach((c) => {
      const checked = $(
        `input[name="${root.dataset.playground}-${c.id}"]:checked`,
        form,
      );
      s[c.id] = checked ? checked.value : c.value;
    });
    return s;
  };
  const update = () => {
    const s = read();
    const off = pg.disabled(s);
    pg.controls.forEach((c) => {
      const set = $(`[data-control="${c.id}"]`, form);
      const note = $("[data-note]", set);
      $$("input", set).forEach((i) => (i.disabled = Boolean(off[c.id])));
      note.hidden = !off[c.id];
      note.textContent = off[c.id] || "";
    });
    const html = pg.render(s);
    stage.innerHTML = html;
    code.innerHTML = highlight(format(html));
  };
  form.addEventListener("change", update);
});

/* ---------- Motion demo ---------- */
$$("[data-motion]").forEach((root) => {
  const dot = $("[data-dot]", root);
  const btn = $("[data-play]", root);
  const note = $("[data-motion-note]", root);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pick = (name) => {
    const el = $(`input[name="mo-${name}"]:checked`, root);
    return el ? el.value : "";
  };
  const apply = () => {
    const d = pick("Duration");
    const e = pick("Easing");
    dot.style.transition = reduce.matches
      ? "none"
      : `transform var(--gen-motion-duration-${d}) var(--gen-motion-easing-${e})`;
    note.textContent = reduce.matches
      ? "Reduced motion is on: the position changes without movement."
      : `Moves 240px with ${$(`input[name="mo-Duration"]:checked + span`, root).textContent} and ${$(`input[name="mo-Easing"]:checked + span`, root).textContent.toLowerCase()}.`;
  };
  btn.addEventListener("click", () => {
    apply();
    dot.classList.toggle("is-end");
  });
  root.addEventListener("change", apply);
  apply();
});

/* ---------- Code view ---------- */
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-code-toggle]");
  if (t) {
    const pre = document.getElementById(t.getAttribute("aria-controls"));
    const open = t.getAttribute("aria-expanded") === "true";
    t.setAttribute("aria-expanded", String(!open));
    pre.hidden = open;
    $(".gen-btn__label", t).textContent = open ? "Show code" : "Hide code";
  }
  const c = ev.target.closest("[data-code-copy]");
  if (c) {
    const pre = document.getElementById(c.dataset.codeCopy);
    const text = pre.textContent;
    const status = $("[data-copy-status]", c.parentElement);
    const done = (msg) => {
      status.textContent = msg;
      const label = $(".gen-btn__label", c);
      const prev = label.textContent;
      label.textContent = msg;
      setTimeout(() => {
        label.textContent = prev;
        status.textContent = "";
      }, 1600);
    };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done("Copied");
      } catch (e) {
        done("Copy failed");
      }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext)
      navigator.clipboard.writeText(text).then(() => done("Copied"), fallback);
    else fallback();
  }
});

/* ---------- Navigation (small screens) ---------- */
const menu = $(".gen-doc-menu");
const nav = $("#site-nav");
if (menu && nav) {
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

/* ---------- Current section in "On this page" ---------- */
const links = $$(".gen-doc-toc a");
if (links.length && "IntersectionObserver" in window) {
  const map = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((a) => a.removeAttribute("aria-current"));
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

/* ---------- Value readouts and contrast ---------- */
function hex(v) {
  v = v.trim();
  if (/^#[0-9a-f]{3}$/i.test(v))
    v =
      "#" +
      v
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("");
  return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
}
function lum(h) {
  const c = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((x) =>
      x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4),
    );
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function readouts() {
  const cs = getComputedStyle(document.documentElement);
  $$("[data-gen-var]").forEach((el) => {
    const v = cs.getPropertyValue(el.dataset.genVar).trim();
    el.textContent = hex(v) ? hex(v).toUpperCase() : v;
  });
  $$("[data-contrast]").forEach((tr) => {
    const f = hex(cs.getPropertyValue(tr.dataset.fg));
    const b = hex(cs.getPropertyValue(tr.dataset.bg));
    const out = $("[data-ratio]", tr);
    if (!f || !b) {
      out.textContent = "n/a";
      return;
    }
    const a = lum(f);
    const d = lum(b);
    const r = (Math.max(a, d) + 0.05) / (Math.min(a, d) + 0.05);
    out.textContent = `${r.toFixed(1)}:1 ${r >= 4.5 ? "AA" : "below AA"}`;
  });
}
readouts();
new MutationObserver(readouts).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-gen-mode"],
});

/* ---------- Preview cards: flip mode ---------- */
function pageMode() {
  return document.documentElement.getAttribute("data-gen-mode") || "light";
}
function syncFlips() {
  const opposite = pageMode() === "dark" ? "light" : "dark";
  $$("[data-flip]").forEach((b) => {
    const card = b.closest(".gen-doc-variant, .gen-doc-play");
    const stage = $(".gen-doc-stage", card);
    if (b.getAttribute("aria-pressed") === "true")
      stage.setAttribute("data-gen-mode", opposite);
    else stage.removeAttribute("data-gen-mode");
  });
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-flip]");
  if (!b) return;
  b.setAttribute(
    "aria-pressed",
    String(b.getAttribute("aria-pressed") !== "true"),
  );
  syncFlips();
});
new MutationObserver(syncFlips).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-gen-mode"],
});

/* ---------- Anatomy ---------- */
$$("[data-anatomy]").forEach((root) => {
  const stage = $("[data-anatomy-stage]", root);
  const parts = $$("[data-part]", root);
  const place = () => {
    $$(".gen-doc-badge", stage).forEach((b) => b.remove());
    const sr = stage.getBoundingClientRect();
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
    const el = stage.querySelector(p.dataset.part);
    if (el) el.classList.add("gen-doc-hl");
    const b = stage.querySelector(`.gen-doc-badge[data-n="${p.dataset.n}"]`);
    if (b) b.classList.add("is-on");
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
  document.fonts && document.fonts.ready.then(place);
  new MutationObserver(() => setTimeout(place, 50)).observe(
    document.documentElement,
    { attributes: true, attributeFilter: ["data-gen-mode"] },
  );
});

/* ---------- Search ---------- */
const dlg = $("#search-dlg");
if (dlg && dlg.showModal) {
  const q = $("#search-q");
  const list = $("#search-results");
  const status = $("#search-status");
  const root = new URL("../", import.meta.url).href;
  let data = null;
  const load = () =>
    data
      ? Promise.resolve(data)
      : fetch(root + "assets/search.json")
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
  const run = async () => {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const d = await load();
    if (!terms.length) {
      list.innerHTML = "";
      status.textContent =
        "Type to search. Arrow keys move, Enter opens, Escape closes.";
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
        return `<li role="option" id="sr-${i}" aria-selected="false" data-href="${root}${e.u}"><span class="gen-doc-sr__t">${esc(e.h || e.t)}</span><span class="gen-doc-sr__g">${esc(e.g)}${e.h ? " / " + esc(e.t) : ""}</span><span class="gen-doc-sr__x">${esc(snip)}</span></li>`;
      })
      .join("");
    q.setAttribute("aria-expanded", String(scored.length > 0));
    status.textContent = scored.length
      ? `${scored.length} results`
      : "No results.";
    mark(0);
  };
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
  q.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown") (ev.preventDefault(), mark(active + 1));
    else if (ev.key === "ArrowUp") (ev.preventDefault(), mark(active - 1));
    else if (ev.key === "Enter") {
      const o = items()[active];
      if (o) location.href = o.dataset.href;
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform))
    $$(".gen-doc-search__k").forEach((k) => (k.textContent = "⌘K"));
}
