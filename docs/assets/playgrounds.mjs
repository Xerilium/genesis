/*
  Genesis live demos.
  Each playground renders real gen-* markup that the hosted stylesheet styles.
  The build uses this module to render the first state; the browser uses it to update.
*/

const P = {
  plus: [
    16,
    "M8 2.5a.5.5 0 0 1 .5.5v4.5H13a.5.5 0 0 1 0 1H8.5V13a.5.5 0 0 1-1 0V8.5H3a.5.5 0 0 1 0-1h4.5V3a.5.5 0 0 1 .5-.5",
  ],
  more: [
    16,
    "M5 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2",
  ],
  trash: [
    20,
    "M8.5 4h3a1.5 1.5 0 0 0-3 0m-1 0a2.5 2.5 0 0 1 5 0h5a.5.5 0 0 1 0 1h-1.05l-1.2 10.34A3 3 0 0 1 12.27 18H7.73a3 3 0 0 1-2.98-2.66L3.55 5H2.5a.5.5 0 0 1 0-1zM5.74 15.23A2 2 0 0 0 7.73 17h4.54a2 2 0 0 0 1.99-1.77L15.44 5H4.56zM8.5 7.5c.28 0 .5.22.5.5v6a.5.5 0 0 1-1 0V8c0-.28.22-.5.5-.5M12 8a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z",
  ],
  success: [
    16,
    "M2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8m6-7a7 7 0 1 0 0 14A7 7 0 0 0 8 1m2.85 5.85a.5.5 0 0 0-.7-.7l-2.9 2.9-1.4-1.4a.5.5 0 1 0-.7.7L6.9 10.1c.2.2.5.2.7 0z",
  ],
  info: [
    16,
    "M8.5 7.5a.5.5 0 1 0-1 0v3a.5.5 0 0 0 1 0zm.25-2a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1M2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8",
  ],
  warning: [
    16,
    "M5.82 2.28a2.5 2.5 0 0 1 4.36 0l4.5 8A2.5 2.5 0 0 1 12.5 14h-9a2.5 2.5 0 0 1-2.18-3.72zm3.49.48a1.5 1.5 0 0 0-2.62 0l-4.5 8a1.5 1.5 0 0 0 1.31 2.24h9a1.5 1.5 0 0 0 1.3-2.23zM8 9.5A.75.75 0 1 1 8 11a.75.75 0 0 1 0-1.5M8 5c.28 0 .5.22.5.5V8a.5.5 0 0 1-1 0V5.5c0-.28.22-.5.5-.5",
  ],
  danger: [
    16,
    "M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1m0 1a6 6 0 1 0 0 12A6 6 0 0 0 8 2m0 8a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5m0-5.5a.5.5 0 0 1 .5.41V8.5a.5.5 0 0 1-1 .09V5c0-.28.22-.5.5-.5",
  ],
  ai: [
    16,
    "M4.5 1A1.5 1.5 0 0 0 3 2.5v11A1.5 1.5 0 0 0 4.5 15h7a1.5 1.5 0 0 0 1.5-1.5V5.7a1.5 1.5 0 0 0-.44-1.06L9.36 1.44A1.5 1.5 0 0 0 8.3 1zM4 2.5a.5.5 0 0 1 .5-.5H8v2.5A1.5 1.5 0 0 0 9.5 6H12v7.5a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5z",
  ],
  pending: [
    16,
    "M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1m0 1a6 6 0 1 0 0 12A6 6 0 0 0 8 2",
  ],
  chevron: [
    16,
    "M3.15 5.65c.2-.2.5-.2.7 0L8 9.79l4.15-4.14a.5.5 0 0 1 .7.7l-4.5 4.5a.5.5 0 0 1-.7 0l-4.5-4.5a.5.5 0 0 1 0-.7",
  ],
  open: [
    20,
    "M6 4a2 2 0 0 0-2 2v8c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2v-2.5a.5.5 0 0 1 1 0V14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h2.5a.5.5 0 0 1 0 1zm5-.5c0-.28.22-.5.5-.5h5c.28 0 .5.22.5.5v5a.5.5 0 0 1-1 0V4.7l-4.15 4.15a.5.5 0 0 1-.7-.7L15.29 4H11.5a.5.5 0 0 1-.5-.5",
  ],
  copy: [
    20,
    "M7 7H5a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2h1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h2zm8-5a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm-4 1a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z",
  ],
  close: [
    16,
    "m2.59 2.72.06-.07a.5.5 0 0 1 .63-.06l.07.06L8 7.29l4.65-4.64a.5.5 0 0 1 .7.7L8.71 8l4.64 4.65c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L8 8.71l-4.65 4.64a.5.5 0 0 1-.7-.7L7.29 8 2.65 3.35a.5.5 0 0 1-.06-.63l.06-.07z",
  ],
};

function icon(name, size) {
  const [vb, d] = P[name];
  const px = size || vb;
  return `<svg class="gen-icon" width="${px}" height="${px}" viewBox="0 0 ${vb} ${vb}" fill="currentColor" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}

const cls = (...a) => a.filter(Boolean).join(" ");

// @req FR:docs-playground/controls.state
const stateClass = {
  hover: "is-hover",
  focus: "is-focus",
  active: "is-active",
};

/* ---------- Button ---------- */
// @req FR:component-button/playground.@playground
// @req FR:component-button/playground.names
const button = {
  title: "Button",
  controls: [
    {
      id: "importance",
      label: "Importance",
      options: [
        ["primary", "Primary"],
        ["secondary", "Secondary"],
        ["tertiary", "Tertiary"],
      ],
      value: "primary",
    },
    {
      id: "intent",
      label: "Intent",
      options: [
        ["default", "Default"],
        ["danger", "Danger"],
      ],
      value: "default",
    },
    {
      id: "intelligence",
      label: "Intelligence",
      options: [
        ["none", "None"],
        ["contextual", "Contextual"],
        ["hero", "Hero"],
      ],
      value: "none",
    },
    {
      id: "size",
      label: "Size",
      options: [
        ["small", "Small"],
        ["medium", "Medium"],
        ["large", "Large"],
        ["hero", "Hero"],
      ],
      value: "medium",
    },
    {
      id: "presentation",
      label: "Presentation",
      options: [
        ["default", "Default"],
        ["icon", "Icon only"],
      ],
      value: "default",
    },
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["active", "Active"],
        ["focus", "Focus-visible"],
        ["busy", "Busy"],
        ["disabled", "Disabled"],
      ],
      value: "resting",
    },
  ],
  // @req FR:docs-playground/controls.blocked
  disabled(s) {
    const d = {};
    if (s.intent === "danger")
      d.intelligence = "Destructive actions carry no intelligence treatment.";
    else if (s.importance === "tertiary")
      d.intelligence =
        "Tertiary actions look the same at every intelligence level.";
    return d;
  },
  // @req FR:docs-playground/controls.blocked.normalize
  normalize(s) {
    const n = { ...s };
    if (n.intent === "danger" || n.importance === "tertiary")
      n.intelligence = "none";
    return n;
  },
  // @req FR:docs-playground/play.render
  render(s) {
    s = this.normalize(s);
    const flux = s.state === "busy" && s.intelligence !== "none";
    const c = cls(
      "gen-btn",
      s.importance === "primary" && "gen-btn--primary",
      s.importance === "tertiary" && "gen-btn--subtle",
      s.intent === "danger" && "gen-btn--danger",
      s.intelligence === "contextual" && "gen-btn--ctx",
      s.intelligence === "hero" && "gen-btn--hero",
      flux && "gen-btn--flux",
      s.presentation === "icon" && "gen-btn--icon",
      s.size === "small" && "gen-btn--compact",
      s.size === "large" && "gen-btn--lg",
      s.size === "hero" && "gen-btn--xl",
      stateClass[s.state],
      "gen-focusable",
    );
    const attrs = cls(
      s.state === "disabled" && 'aria-disabled="true"',
      s.state === "busy" && 'aria-busy="true"',
      s.presentation === "icon" &&
        `aria-label="${s.intent === "danger" ? "Delete request" : "Add request"}"`,
    );
    const ic = icon(s.intent === "danger" ? "trash" : "plus", 16);
    const word =
      s.state === "busy"
        ? "Saving"
        : s.intent === "danger"
          ? "Delete request"
          : s.intelligence === "none"
            ? "New request"
            : "Run analysis";
    const glow =
      s.intelligence === "hero"
        ? '<span class="gen-btn__glow" aria-hidden="true"><i></i></span>'
        : "";
    const label = `<span class="gen-btn__label">${word}</span>`;
    const spin =
      s.state === "busy"
        ? '<span class="gen-spinner gen-spinner--over" aria-hidden="true"></span>'
        : "";
    const inner =
      s.presentation === "icon" ? ic : s.withIcon ? ic + label : label;
    return `<button class="${c}"${attrs ? " " + attrs : ""}>${glow}${inner}${spin}</button>`;
  },
};

/* ---------- Input ---------- */
// @req FR:component-field/playground.@playground
const input = {
  title: "Input",
  controls: [
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["focus", "Focus-visible"],
        ["filled", "Filled"],
        ["readonly", "Read-only"],
        ["disabled", "Disabled"],
      ],
      value: "resting",
    },
    {
      id: "validation",
      label: "Validation",
      options: [
        ["default", "Default"],
        ["warning", "Warning"],
        ["error", "Error"],
      ],
      value: "default",
    },
    {
      id: "intelligence",
      label: "Intelligence",
      options: [
        ["none", "None"],
        ["contextual", "Contextual"],
      ],
      value: "none",
    },
    {
      id: "format",
      label: "Format",
      options: [
        ["text", "Text"],
        ["mono", "Identifier"],
      ],
      value: "text",
    },
  ],
  // @req FR:docs-playground/controls.blocked
  disabled(s) {
    return s.state === "disabled" || s.state === "readonly"
      ? { validation: "Disabled and read-only fields show no validation." }
      : {};
  },
  // @req FR:docs-playground/controls.blocked.normalize
  normalize(s) {
    const n = { ...s };
    if (n.state === "disabled" || n.state === "readonly")
      n.validation = "default";
    return n;
  },
  // @req FR:docs-playground/play.render
  render(s) {
    s = this.normalize(s);
    const mono = s.format === "mono";
    const filled =
      (s.state !== "resting" && s.state !== "hover" && s.state !== "focus") ||
      s.validation !== "default" ||
      s.intelligence === "contextual";
    const value = mono
      ? "REQ-1042"
      : s.intelligence === "contextual"
        ? "Review quarterly access changes"
        : "Quarterly review";
    const c = cls(
      "gen-input",
      s.intelligence === "contextual" && "gen-input--ctx",
      mono && "gen-input--mono",
      stateClass[s.state],
    );
    const a = cls(
      filled
        ? `value="${value}"`
        : `placeholder="${mono ? "REQ-0000" : "Enter a value"}"`,
      s.state === "readonly" && "readonly",
      s.state === "disabled" && "disabled",
      s.validation === "error" && 'aria-invalid="true"',
      s.validation === "warning" && 'data-state="warning"',
      s.validation !== "default" && 'aria-describedby="pg-input-help"',
    );
    const help = {
      warning: "Logs older than 1 day are deleted.",
      error: "Enter a valid email address.",
    }[s.validation];
    const msg = help
      ? `<span class="gen-field__help" id="pg-input-help">${help}</span>`
      : "";
    return `<div class="gen-field"><label class="gen-field__label" for="pg-input">${mono ? "Request ID" : "Name"}</label><input class="${c}" id="pg-input" type="text" ${a}/>${msg}</div>`;
  },
};

/* ---------- Flag ---------- */
// @req FR:component-flag/playground.@playground
// @req FR:component-flag/playground.names
export const flag = {
  title: "Flag",
  controls: [
    {
      id: "status",
      label: "Status",
      options: [
        ["neutral", "Neutral"],
        ["success", "Success"],
        ["info", "Information"],
        ["warning", "Warning"],
        ["danger", "Danger"],
        ["intelligence", "Intelligence"],
      ],
      value: "info",
    },
    {
      id: "size",
      label: "Size",
      options: [
        ["default", "Default"],
        ["compact", "Compact"],
      ],
      value: "default",
    },
    {
      id: "emphasis",
      label: "Emphasis",
      options: [
        ["default", "Default"],
        ["quiet", "Quiet"],
      ],
      value: "default",
    },
  ],
  disabled(s) {
    return s.status === "intelligence"
      ? { emphasis: "Intelligence provenance always keeps its edge." }
      : {};
  },
  normalize(s) {
    const n = { ...s };
    if (n.status === "intelligence") n.emphasis = "default";
    return n;
  },
  render(s) {
    s = this.normalize(s);
    const words = {
      neutral: "Pending",
      success: "Approved",
      info: "In review",
      warning: "Needs changes",
      danger: "Rejected",
      intelligence: "Generated draft",
    };
    const icons = { neutral: "pending", intelligence: "ai" };
    const c = cls(
      "gen-flag",
      s.status !== "neutral" &&
        `gen-flag--${s.status === "intelligence" ? "ai" : s.status}`,
      s.size === "compact" && "gen-flag--compact",
      s.emphasis === "quiet" && "gen-flag--quiet",
    );
    return `<span class="${c}">${icon(icons[s.status] || s.status, 16)}<span class="gen-flag__label">${words[s.status]}</span></span>`;
  },
};

/* ---------- Split button ---------- */
const menuItems = (state) => {
  const item = (label, ic, hint, extra = "", attrs = "") =>
    `<li role="none"><button type="button" class="gen-menu__item${extra}" role="menuitem" tabindex="-1"${attrs}><span class="gen-menu__icon" aria-hidden="true">${ic ? icon(ic, 20) : ""}</span><span class="gen-menu__label">${label}</span>${hint ? `<span class="gen-menu__hint gen-mono">${hint}</span>` : ""}</button></li>`;
  const stateCls = { hover: " is-hover", focus: " is-focus" }[state] || "";
  return (
    item("Open request", "open", "Enter", stateCls) +
    item("Duplicate", "copy", "D") +
    item(
      'Archive<span class="gen-sr">, unavailable until the request closes</span>',
      "",
      "",
      "",
      ' aria-disabled="true"',
    ) +
    '<li role="separator" class="gen-menu__sep"></li>' +
    item("Delete request", "trash", "", " gen-menu__item--danger")
  );
};
const split = {
  title: "Split button",
  controls: [
    {
      id: "importance",
      label: "Importance",
      options: [
        ["primary", "Primary"],
        ["secondary", "Secondary"],
      ],
      value: "primary",
    },
    {
      id: "size",
      label: "Size",
      options: [
        ["small", "Small"],
        ["medium", "Medium"],
        ["large", "Large"],
      ],
      value: "medium",
    },
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["focus", "Focus-visible"],
        ["open", "Menu open"],
        ["disabled", "Disabled"],
      ],
      value: "resting",
    },
  ],
  disabled: () => ({}),
  render(s) {
    const base = (extra) =>
      cls(
        "gen-btn",
        s.importance === "primary" && "gen-btn--primary",
        s.size === "small" && "gen-btn--compact",
        s.size === "large" && "gen-btn--lg",
        extra,
        "gen-focusable",
      );
    const st = stateClass[s.state];
    const off = s.state === "disabled" ? ' aria-disabled="true"' : "";
    const open = s.state === "open";
    return `<div class="gen-split" role="group"><button type="button" class="${base(st)}"${off}><span class="gen-btn__label">Create request</span></button><button type="button" class="${base(`${st || ""} gen-btn--icon`)}" aria-haspopup="menu" aria-expanded="${open}" aria-label="More options"${off}>${icon("chevron", 16)}</button>${open ? `<ul class="gen-menu" role="menu" aria-label="More options">${menuItems("")}</ul>` : ""}</div>`;
  },
};

/* ---------- Action menu ---------- */
const menu = {
  title: "Action menu",
  controls: [
    {
      id: "open",
      label: "Menu",
      options: [
        ["closed", "Closed"],
        ["open", "Open"],
      ],
      value: "open",
    },
    {
      id: "material",
      label: "Material",
      options: [
        ["solid", "Solid"],
        ["glass", "Glass"],
      ],
      value: "solid",
    },
    {
      id: "item",
      label: "Item state",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["focus", "Focus-visible"],
      ],
      value: "resting",
    },
  ],
  disabled(s) {
    return s.open === "closed"
      ? {
          material: "A closed menu has no surface.",
          item: "A closed menu has no items.",
        }
      : {};
  },
  normalize(s) {
    const n = { ...s };
    if (n.open === "closed") {
      n.material = "solid";
      n.item = "resting";
    }
    return n;
  },
  render(s) {
    s = this.normalize(s);
    const open = s.open === "open";
    return `<div class="gen-menu-host"><button type="button" class="gen-btn gen-focusable" aria-haspopup="menu" aria-expanded="${open}"${open ? ' aria-controls="pg-menu"' : ""}><span class="gen-btn__label">Actions</span>${icon("chevron", 16)}</button>${open ? `<ul class="gen-menu${s.material === "glass" ? " gen-menu--glass" : ""}" id="pg-menu" role="menu" aria-label="Request actions">${menuItems(s.item)}</ul>` : ""}</div>`;
  },
};

/* ---------- Filter pill ---------- */
const pill = {
  title: "Filter pill",
  controls: [
    {
      id: "form",
      label: "Form",
      options: [
        ["toggle", "Toggle"],
        ["applied", "Applied"],
      ],
      value: "toggle",
    },
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["active", "Active"],
        ["focus", "Focus-visible"],
        ["pressed", "Pressed"],
        ["disabled", "Disabled"],
      ],
      value: "resting",
    },
    {
      id: "count",
      label: "Count",
      options: [
        ["no", "None"],
        ["yes", "Shown"],
      ],
      value: "no",
    },
  ],
  disabled(s) {
    const d = {};
    if (s.form === "applied") {
      d.count = "An applied pill shows its value, not a count.";
      d.state = {
        note: "An applied pill has no pressed or disabled state.",
        values: ["pressed", "disabled"],
      };
    }
    return d;
  },
  normalize(s) {
    const n = { ...s };
    if (n.form === "applied") {
      n.count = "no";
      if (n.state === "pressed" || n.state === "disabled") n.state = "resting";
    }
    return n;
  },
  render(s) {
    s = this.normalize(s);
    if (s.form === "applied") {
      const c = cls("gen-pill gen-pill--applied", stateClass[s.state]);
      return `<span class="${c}"><button type="button" class="gen-pill__edit gen-focusable" aria-label="Edit filter Status: Open"><span class="gen-pill__field">Status:</span> <span>Open</span></button><button type="button" class="gen-pill__close gen-focusable" aria-label="Remove filter Status">${icon("close", 16)}</button></span>`;
    }
    const c = cls("gen-pill", stateClass[s.state], "gen-focusable");
    const count =
      s.count === "yes" ? '<span class="gen-pill__count">12</span>' : "";
    return `<button type="button" class="${c}" aria-pressed="${s.state === "pressed"}"${s.state === "disabled" ? ' aria-disabled="true"' : ""}>Assigned to me${count}</button>`;
  },
};

/* ---------- Head ---------- */
// @req FR:component-head/playground.@playground
// @req FR:component-head/playground.names
const head = {
  title: "Head",
  controls: [
    {
      id: "variant",
      label: "Variant",
      options: [
        ["page", "Page"],
        ["section", "Section"],
      ],
      value: "page",
    },
    {
      id: "intelligence",
      label: "Intelligence",
      options: [
        ["none", "None"],
        ["contextual", "Contextual"],
      ],
      value: "none",
    },
    {
      id: "state",
      label: "State",
      options: [
        ["default", "Default"],
        ["loading", "Loading"],
        ["error", "Error"],
      ],
      value: "default",
    },
  ],
  disabled(s) {
    return s.variant === "section"
      ? { intelligence: "A section head has no wash." }
      : {};
  },
  normalize(s) {
    const n = { ...s };
    if (n.variant === "section") n.intelligence = "none";
    return n;
  },
  render(s) {
    s = this.normalize(s);
    const section = s.variant === "section";
    const c = cls(
      "gen-head",
      section && "gen-head--section",
      s.intelligence === "contextual" && "gen-head--wash",
      s.state === "error" && "gen-head--error",
    );
    if (s.state === "loading")
      return `<header class="${c}" aria-busy="true"><span class="gen-skeleton gen-head__skeleton--eyebrow"></span><span class="gen-skeleton gen-head__skeleton--title"></span><span class="gen-skeleton gen-head__skeleton--text"></span><${section ? "h2" : "h1"} class="gen-sr">Loading</${section ? "h2" : "h1"}></header>`;
    const ai = s.intelligence === "contextual";
    const tag = section ? "h2" : "h1";
    const crumbs = section
      ? ""
      : '<nav aria-label="Breadcrumb"><ol class="gen-head__crumbs"><li><a class="gen-focusable" href="#">Workspace</a></li><li><a class="gen-focusable" href="#">Requests</a></li><li aria-current="page">REQ-1042</li></ol></nav>';
    const title = section
      ? "Open requests"
      : ai
        ? "Draft summary"
        : "Review request";
    const actions = section
      ? '<a class="gen-focusable" href="#">View all</a>'
      : `<button type="button" class="gen-btn gen-focusable"><span class="gen-btn__label">${ai ? "Edit" : "Share"}</span></button><button type="button" class="gen-btn gen-btn--primary gen-focusable"><span class="gen-btn__label">${ai ? "Accept draft" : "Approve"}</span></button>`;
    const alert =
      s.state === "error"
        ? `<div class="gen-alert" role="alert">${icon("danger", 16)}<span>Approval failed. Retry the request.</span></div>`
        : "";
    const desc =
      section || ai
        ? ""
        : '<p class="gen-head__desc">Check the summary, add comments, and approve or return the request.</p>';
    const meta = section
      ? ""
      : ai
        ? `<div class="gen-head__meta"><span class="gen-flag gen-flag--ai">${icon("ai", 16)}<span class="gen-flag__label">Generated draft</span></span><span>Written from 3 sources</span></div>`
        : `<div class="gen-head__meta"><span class="gen-mono">REQ-1042</span><span class="gen-flag gen-flag--info">${icon("info", 16)}<span class="gen-flag__label">In review</span></span><span>Updated <time class="gen-mono">09:42</time></span></div>`;
    return `<header class="${c}">${crumbs}<div class="gen-head__row"><${tag} class="gen-head__title">${title}</${tag}><div class="gen-head__actions">${actions}</div></div>${alert}${desc}${meta}</header>`;
  },
};

/* ---------- Toast ---------- */
// @req FR:component-toast/playground.@playground
const toast = {
  title: "Toast",
  controls: [
    {
      id: "kind",
      label: "Kind",
      options: [
        ["neutral", "Neutral"],
        ["success", "Success"],
        ["info", "Information"],
        ["warning", "Warning"],
        ["danger", "Danger"],
      ],
      value: "success",
    },
    {
      id: "action",
      label: "Action",
      options: [
        ["none", "None"],
        ["one", "One action"],
      ],
      value: "none",
    },
  ],
  disabled: () => ({}),
  // @req FR:docs-playground/play.render
  render(s) {
    const copy = {
      success: ["Request approved", "REQ-1042 moved to Approved."],
      info: ["Review started", "REQ-1042 is with the reviewer."],
      warning: ["Review due soon", "3 requests are due in 2 hours."],
      danger: ["Approval failed", "REQ-1042 could not be approved."],
      neutral: ["Draft saved", "REQ-1042 changes are saved."],
      ai: ["Summary ready", "A summary of REQ-1042 is ready to review."],
    }[s.kind];
    const act =
      s.action === "one"
        ? `<div class="gen-toast__actions"><button class="gen-btn gen-btn--compact gen-focusable"><span class="gen-btn__label">${s.kind === "danger" ? "Retry" : "View"}</span></button></div>`
        : "";
    const close = `<button class="gen-btn gen-btn--subtle gen-btn--icon gen-btn--compact gen-focusable" aria-label="Close notification" data-close-toast>${icon("close", 16)}</button>`;
    return `<div class="gen-toast${s.kind === "neutral" ? "" : ` gen-toast--${s.kind}`}" role="${s.kind === "danger" ? "alert" : "status"}"><span class="gen-toast__icon" aria-hidden="true">${icon(s.kind === "neutral" ? "info" : s.kind, 20)}</span><div><p class="gen-toast__title">${copy[0]}</p><p class="gen-toast__text">${copy[1]}</p>${act}</div>${close}</div>`;
  },
};

/* ---------- Row ---------- */
// @req FR:component-list/playground.@playground
const row = {
  title: "List row",
  controls: [
    {
      id: "state",
      label: "State",
      options: [
        ["default", "Default"],
        ["hover", "Hover"],
        ["focus", "Focus-visible"],
        ["loading", "Loading"],
        ["error", "Error"],
      ],
      value: "default",
    },
    {
      id: "intelligence",
      label: "Intelligence",
      options: [
        ["none", "None"],
        ["contextual", "Contextual"],
      ],
      value: "none",
    },
    {
      id: "selected",
      label: "Selection",
      options: [
        ["no", "Not selected"],
        ["yes", "Selected"],
      ],
      value: "no",
    },
  ],
  // @req FR:docs-playground/controls.blocked
  disabled(s) {
    return s.state === "loading"
      ? { selected: "A loading row has no selection." }
      : {};
  },
  // @req FR:docs-playground/controls.blocked.normalize
  normalize(s) {
    const n = { ...s };
    if (n.state === "loading") n.selected = "no";
    return n;
  },
  // @req FR:docs-playground/play.render
  render(s) {
    s = this.normalize(s);
    const selected = s.selected === "yes";
    const c = cls(
      "gen-row",
      selected && "is-selected",
      s.intelligence === "contextual" && "gen-row--ai",
      s.state === "error" && "gen-row--error",
      s.state === "loading" && "gen-row--loading",
      stateClass[s.state],
    );
    if (s.state === "loading")
      return `<ul class="gen-list"><li><div class="${c}" aria-busy="true"><span class="gen-row__check"></span><div class="gen-row__main"><span class="gen-skeleton" style="inline-size: 40%"></span><span class="gen-skeleton" style="inline-size: 24%"></span></div><span class="gen-sr">Loading</span></div></li></ul>`;
    const check = selected
      ? icon("success", 16)
      : s.state === "error"
        ? icon("danger", 16)
        : "";
    return `<ul class="gen-list"><li><div class="${c}"><span class="gen-row__check" aria-hidden="true">${check}</span><div class="gen-row__main"><a class="gen-row__title gen-focusable" href="#"${selected ? ' aria-current="true"' : ""}>Review request${selected ? '<span class="gen-sr">, selected</span>' : ""}</a><span class="gen-row__meta"><span class="gen-mono">REQ-1042</span><span>Updated <time class="gen-mono">09:42</time></span></span></div><div class="gen-row__trail"><button class="gen-btn gen-btn--subtle gen-btn--icon gen-btn--compact gen-focusable" aria-label="More actions for Review request REQ-1042">${icon("more", 16)}</button></div></div></li></ul>`;
  },
};

// @req FR:docs-playground/play.options
export const playgrounds = {
  button,
  split,
  menu,
  input,
  toast,
  pill,
  flag,
  head,
  "list-row": row,
};

export function defaults(pg) {
  const s = {};
  for (const c of pg.controls) s[c.id] = c.value;
  return s;
}

/* Readable markup for the code view */
const VOID = /^<(area|base|br|col|hr|img|input|link|meta|path)\b/;
// @req FR:docs-playground/code.view
export function format(html) {
  const parts = html.replace(/>\s+</g, "><").match(/<[^>]+>|[^<]+/g) || [];
  const out = [];
  let depth = 0;
  const pad = () => "  ".repeat(Math.max(depth, 0));
  for (let i = 0; i < parts.length; i++) {
    const t = parts[i];
    if (t[0] !== "<") {
      if (t.trim()) out.push(pad() + t.trim());
      continue;
    }
    if (t.startsWith("</")) {
      depth--;
      out.push(pad() + t);
      continue;
    }
    if (t.startsWith("<!")) {
      out.push(pad() + t);
      continue;
    }
    const closed = VOID.test(t) || t.endsWith("/>");
    const name = (t.match(/^<([a-z0-9-]+)/i) || [])[1];
    if (
      !closed &&
      parts[i + 1] &&
      parts[i + 1][0] !== "<" &&
      parts[i + 2] === `</${name}>`
    ) {
      out.push(pad() + t + parts[i + 1].trim() + parts[i + 2]);
      i += 2;
      continue;
    }
    out.push(pad() + t);
    if (!closed) depth++;
  }
  return out.join("\n");
}

/* Light syntax color for the code view */
// @req FR:docs-playground/code.view.highlight
export function highlight(code) {
  return code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"([^"]*)"/g, '<span class="tk-s">"$1"</span>')
    .replace(/(&lt;\/?)([a-z][a-z0-9-]*)/g, '$1<span class="tk-t">$2</span>')
    .replace(
      /(\s)([a-z][a-z0-9:-]*)(=<span class="tk-s">)/g,
      '$1<span class="tk-a">$2</span>$3',
    );
}

/* A ruled-out control is a note string (whole group) or { note, values } (some choices). */
export const isBlocked = (off, value) =>
  Boolean(off) && (typeof off === "string" || off.values.includes(value));
export const noteOf = (off) =>
  !off ? "" : typeof off === "string" ? off : off.note;
/* ---------- Story embeds ---------- */
const btn = (o) =>
  button.render({
    importance: "secondary",
    intent: "default",
    intelligence: "none",
    size: "medium",
    presentation: "default",
    state: "resting",
    ...o,
  });
const fld = (o, id) =>
  input
    .render({
      state: "filled",
      validation: "default",
      intelligence: "none",
      format: "text",
      ...o,
    })
    .replace(/pg-input/g, id);

const LEVELS = [
  ["none", "None", "Quiet. Structure carries the meaning."],
  ["contextual", "Contextual", "A rim of light marks help that is near."],
  ["hero", "Hero", "A glow marks the one action that thinks for you."],
];

/**
 * Live embeds for the home story. Each `render` returns the same gen-* markup as a playground.
 * @req FR:docs-story/embed.render, FR:docs-story/embed.intelligence, FR:docs-story/embed.output
 */
export const embeds = {
  /* Intelligence: the three treatments on live components. state: resting | working */
  intelligence: {
    defaults: { state: "resting" },
    render(s) {
      const busy = s.state === "working";
      return LEVELS.map(([lvl, name, note]) => {
        const primary = btn({
          importance:
            lvl === "none"
              ? "primary"
              : lvl === "hero"
                ? "primary"
                : "secondary",
          intelligence: lvl,
          state: busy && lvl !== "none" ? "busy" : "resting",
        });
        const field = fld(
          { intelligence: lvl === "hero" ? "contextual" : lvl },
          `em-in-${lvl}`,
        );
        const rw = row.render({
          state: "default",
          intelligence: lvl === "none" ? "none" : "contextual",
          selected: "no",
        });
        return `<div class="st-lvl st-lvl--${lvl}"><p class="st-lvl__n gen-mono">${name}</p><p class="st-lvl__d">${note}</p><div class="st-lvl__stage">${primary}${field}${rw}</div><\/div>`;
      }).join("");
    },
  },
  /* Workflow: components working together. intel: none | contextual */
  workflow: {
    defaults: { intel: "contextual" },
    render(s) {
      const ai = s.intel === "contextual";
      const rows = [
        ["REQ-1042", "Review quarterly access changes", "09:42", "info", true],
        ["REQ-1041", "Approve vendor onboarding", "09:10", "warning", false],
        [
          "REQ-1038",
          "Rotate shared credentials",
          "Yesterday",
          "success",
          false,
        ],
        ["REQ-1033", "Archive stale workspaces", "Mon", "info", false],
      ];
      const list = rows
        .map(
          ([id, t, when, kind, sel], i) =>
            `<li><div class="gen-row${sel ? " is-selected" : ""}${ai && i === 0 ? " gen-row--ai" : ""}" data-req="${id}" data-kind="${kind}"><span class="gen-row__check" aria-hidden="true">${sel ? icon("success", 16) : ""}</span><div class="gen-row__main"><a class="gen-row__title gen-focusable" href="#"${sel ? ' aria-current="true"' : ""}>${t}${sel ? '<span class="gen-sr">, selected</span>' : ""}</a><span class="gen-row__meta"><span class="gen-mono">${id}</span><span>Updated <time class="gen-mono">${when}</time></span></span></div></div><\/li>`,
        )
        .join("");
      return `<div class="st-win__bar"><ol class="gen-head__crumbs"><li>Workspace</li><li aria-current="page">Requests</li></ol><div class="st-win__acts">${btn({ importance: "primary", size: "small" }).replace("New request", "New request")}${btn({ intelligence: ai ? "contextual" : "none", size: "small" }).replace(ai ? "Run analysis" : "New request", "Summarize")}</div></div>
<div class="st-win__pills"><span class="gen-pill gen-pill--applied"><button class="gen-pill__edit gen-focusable" aria-label="Edit filter Status: Open"><span class="gen-pill__field">Status:</span> <span>Open</span></button><button class="gen-pill__close gen-focusable" aria-label="Remove filter Status">${icon("close", 16)}</button></span><button type="button" class="gen-pill gen-focusable" aria-pressed="false"><span>Assigned to me</span></button><button type="button" class="gen-pill gen-focusable" aria-pressed="false"><span>Due today</span></button></div>
<div class="st-win__body"><ul class="gen-list" data-req-list>${list}</ul><div class="st-win__detail" data-req-detail><p class="gen-mono st-win__id" data-req-id>REQ-1042</p><h3 class="st-win__t" data-req-title>Review quarterly access changes</h3><p class="st-win__flags" data-req-flag>${flag.render({ status: "info", size: "default", emphasis: "default" })}</p>${fld({ state: "resting" }, "em-wf-in").replace("Name", "Comment").replace('value="Review quarterly access changes"', 'value="Looks good"')}<div class="st-win__acts">${btn({ importance: "primary", intelligence: "none" }).replace("New request", "Approve")}${btn({}).replace("New request", "Request changes")}</div></div></div>
<div class="st-win__toast" data-req-toast aria-live="polite"><\/div>`;
    },
  },
};
