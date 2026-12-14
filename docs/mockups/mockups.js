/* Mockup behavior: mode toggle and a few live interactions. No dependencies. */
(function () {
  var root = document.documentElement;
  var KEY = "gen-mockup-mode";
  var mode = "light";
  try {
    mode =
      localStorage.getItem(KEY) ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  } catch (e) {}
  function apply(next, save) {
    mode = next;
    root.setAttribute("data-gen-mode", next);
    var t = document.getElementById("mode-toggle");
    if (t) {
      t.setAttribute("aria-pressed", String(next === "dark"));
    }
    if (!save) return;
    try {
      localStorage.setItem(KEY, next);
    } catch (e) {}
  }
  apply(mode, false);
  var toggle = document.getElementById("mode-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      apply(mode === "dark" ? "light" : "dark", true);
    });
  }

  document.addEventListener("click", function (ev) {
    var pill = ev.target.closest(".gen-pill[aria-pressed]");
    if (pill && pill.getAttribute("aria-disabled") !== "true") {
      pill.setAttribute(
        "aria-pressed",
        String(pill.getAttribute("aria-pressed") !== "true"),
      );
    }
    var close = ev.target.closest("[data-close-toast]");
    if (close) {
      var toast = close.closest(".gen-toast");
      if (toast) toast.hidden = true;
    }
    var trig = ev.target.closest("[data-menu-trigger]");
    if (trig) {
      var menu = document.getElementById(trig.getAttribute("aria-controls"));
      var open = trig.getAttribute("aria-expanded") === "true";
      trig.setAttribute("aria-expanded", String(!open));
      if (menu) menu.hidden = open;
    }
    if (ev.target.closest("a[href='#']")) ev.preventDefault();
  });
  function items(menu) {
    return Array.prototype.slice.call(
      menu.querySelectorAll("[role^='menuitem']:not([aria-disabled='true'])"),
    );
  }
  function focusItem(menu, i) {
    var list = items(menu);
    if (!list.length) return;
    list.forEach(function (el) {
      el.tabIndex = -1;
    });
    var el = list[(i + list.length) % list.length];
    el.tabIndex = 0;
    el.focus();
  }
  document.addEventListener("click", function (ev) {
    var trig = ev.target.closest("[data-menu-trigger]");
    if (!trig) return;
    var menu = document.getElementById(trig.getAttribute("aria-controls"));
    if (menu && !menu.hidden) focusItem(menu, 0);
  });
  document.addEventListener("keydown", function (ev) {
    var menu = ev.target.closest && ev.target.closest("[role='menu']");
    if (menu && ["ArrowDown", "ArrowUp", "Home", "End"].indexOf(ev.key) > -1) {
      ev.preventDefault();
      var list = items(menu);
      var i = list.indexOf(ev.target);
      focusItem(
        menu,
        ev.key === "Home"
          ? 0
          : ev.key === "End"
            ? -1
            : ev.key === "ArrowDown"
              ? i + 1
              : i - 1,
      );
    }
  });
  function closeMenu(t, refocus) {
    t.setAttribute("aria-expanded", "false");
    var m = document.getElementById(t.getAttribute("aria-controls"));
    if (m) m.hidden = true;
    if (refocus) t.focus();
  }
  document.addEventListener("keydown", function (ev) {
    var trig = ev.target.closest && ev.target.closest("[data-menu-trigger]");
    if (trig && ev.key === "ArrowDown") {
      ev.preventDefault();
      var m = document.getElementById(trig.getAttribute("aria-controls"));
      if (m) {
        trig.setAttribute("aria-expanded", "true");
        m.hidden = false;
        focusItem(m, 0);
      }
      return;
    }
    if (ev.key !== "Escape") return;
    var owner = ev.target.closest && ev.target.closest("[role='menu']");
    var open = document.querySelectorAll(
      "[data-menu-trigger][aria-expanded='true']",
    );
    Array.prototype.forEach.call(open, function (t) {
      var menu = document.getElementById(t.getAttribute("aria-controls"));
      closeMenu(t, owner ? menu === owner : t === ev.target);
    });
  });
  document.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-menu-trigger], [role='menu']")) return;
    var open = document.querySelectorAll(
      "[data-menu-trigger][aria-expanded='true']",
    );
    Array.prototype.forEach.call(open, function (t) {
      closeMenu(t, false);
    });
  });
  document.addEventListener("focusout", function (ev) {
    var menu = ev.target.closest && ev.target.closest("[role='menu']");
    if (!menu || menu.contains(ev.relatedTarget)) return;
    var t = document.querySelector(
      "[data-menu-trigger][aria-controls='" + menu.id + "']",
    );
    if (t && ev.relatedTarget !== t) closeMenu(t, false);
  });
})();

document.querySelectorAll("input[data-indeterminate]").forEach(function (el) {
  el.indeterminate = true;
});
