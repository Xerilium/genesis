/*
  Genesis live demos.
  Each playground renders real gen-* markup from mockups.css.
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

const stateClass = {
  hover: "is-hover",
  focus: "is-focus",
  active: "is-active",
};

/* ---------- Button ---------- */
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
        ["standard", "Standard"],
        ["destructive", "Destructive"],
      ],
      value: "standard",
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
      ],
      value: "medium",
    },
    {
      id: "presentation",
      label: "Presentation",
      options: [
        ["text", "Text"],
        ["icon-text", "Icon and text"],
        ["icon", "Icon only"],
      ],
      value: "text",
    },
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["active", "Active"],
        ["focus", "Focus-visible"],
        ["progress", "In progress"],
        ["disabled", "Disabled"],
      ],
      value: "resting",
    },
  ],
  disabled(s) {
    const d = {};
    if (s.intent === "destructive")
      d.intelligence = "Destructive actions carry no intelligence treatment.";
    else if (s.importance === "tertiary")
      d.intelligence =
        "Tertiary actions look the same at every intelligence level.";
    return d;
  },
  normalize(s) {
    const n = { ...s };
    if (n.intent === "destructive" || n.importance === "tertiary")
      n.intelligence = "none";
    return n;
  },
  render(s) {
    s = this.normalize(s);
    const flux = s.state === "progress" && s.intelligence !== "none";
    const c = cls(
      "gen-btn",
      s.importance === "primary" && "gen-btn--primary",
      s.importance === "tertiary" && "gen-btn--subtle",
      s.intent === "destructive" && "gen-btn--danger",
      s.intelligence === "contextual" && "gen-btn--ctx",
      s.intelligence === "hero" && "gen-btn--hero",
      flux && "gen-btn--flux",
      s.presentation === "icon" && "gen-btn--icon",
      s.size === "small" && "gen-btn--compact",
      s.size === "large" && "gen-btn--lg",
      stateClass[s.state],
      "gen-focusable",
    );
    const attrs = cls(
      s.state === "disabled" && 'aria-disabled="true"',
      s.state === "progress" && 'aria-busy="true"',
      s.presentation === "icon" &&
        `aria-label="${s.intent === "destructive" ? "Delete request" : "Add request"}"`,
    );
    const ic = icon(s.intent === "destructive" ? "trash" : "plus", 16);
    const word =
      s.state === "progress"
        ? "Saving"
        : s.intent === "destructive"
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
      s.state === "progress"
        ? '<span class="gen-spinner gen-spinner--over" aria-hidden="true"></span>'
        : "";
    const inner =
      s.presentation === "icon"
        ? ic
        : s.presentation === "icon-text"
          ? ic + label
          : label;
    return `<button class="${c}"${attrs ? " " + attrs : ""}>${glow}${inner}${spin}</button>`;
  },
};

/* ---------- Input ---------- */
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
        ["none", "None"],
        ["success", "Success"],
        ["warning", "Warning"],
        ["error", "Error"],
      ],
      value: "none",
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
  disabled(s) {
    return s.state === "disabled" || s.state === "readonly"
      ? { validation: "Disabled and read-only fields show no validation." }
      : {};
  },
  normalize(s) {
    const n = { ...s };
    if (n.state === "disabled" || n.state === "readonly") n.validation = "none";
    return n;
  },
  render(s) {
    s = this.normalize(s);
    const mono = s.format === "mono";
    const filled =
      (s.state !== "resting" && s.state !== "hover" && s.state !== "focus") ||
      s.validation !== "none" ||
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
      s.validation !== "none" && 'aria-describedby="pg-input-msg"',
    );
    const msgs = {
      success: ["success", "success", "Connection verified."],
      warning: ["warning", "warning", "Logs older than 1 day are deleted."],
      error: ["danger", "danger", "Enter a valid email address."],
    };
    const m = msgs[s.validation];
    const msg = m
      ? `<span class="gen-msg gen-msg--${m[0]}" id="pg-input-msg">${icon(m[1], 16)}<span>${m[2]}</span></span>`
      : "";
    const sug =
      s.intelligence === "contextual"
        ? '<span class="gen-suggest"><span>Suggested from the request.</span><button class="gen-btn gen-btn--subtle gen-btn--compact gen-focusable"><span class="gen-btn__label">Accept</span></button><button class="gen-btn gen-btn--subtle gen-btn--compact gen-focusable"><span class="gen-btn__label">Dismiss</span></button></span>'
        : "";
    return `<div class="gen-field"><label class="gen-field__label" for="pg-input">${mono ? "Request ID" : "Name"}</label><input class="${c}" id="pg-input" type="text" ${a}/>${msg}${sug}</div>`;
  },
};

/* ---------- Flag ---------- */
const flag = {
  title: "Flag",
  controls: [
    {
      id: "kind",
      label: "Kind",
      options: [
        ["success", "Success"],
        ["info", "Information"],
        ["warning", "Warning"],
        ["danger", "Failure"],
        ["ai", "Intelligence"],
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
  disabled: () => ({}),
  render(s) {
    const words = {
      success: "Approved",
      info: "In review",
      warning: "Needs changes",
      danger: "Rejected",
      ai: "Generated draft",
    };
    const c = cls(
      "gen-flag",
      `gen-flag--${s.kind}`,
      s.size === "compact" && "gen-flag--compact",
      s.emphasis === "quiet" && "gen-flag--quiet",
    );
    return `<span class="${c}">${icon(s.kind, 16)}<span class="gen-flag__label">${words[s.kind]}</span></span>`;
  },
};

/* ---------- Toast ---------- */
const toast = {
  title: "Toast",
  controls: [
    {
      id: "kind",
      label: "Kind",
      options: [
        ["success", "Success"],
        ["info", "Information"],
        ["warning", "Warning"],
        ["danger", "Failure"],
        ["ai", "Intelligence"],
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
  render(s) {
    const copy = {
      success: ["Request approved", "REQ-1042 moved to Approved."],
      info: ["Review started", "REQ-1042 is with the reviewer."],
      warning: ["Review due soon", "3 requests are due in 2 hours."],
      danger: ["Approval failed", "REQ-1042 could not be approved."],
      ai: ["Agent finished", "Summarized 3 files in 12 seconds."],
    }[s.kind];
    const act =
      s.action === "one"
        ? `<div class="gen-toast__actions"><button class="gen-btn gen-btn--compact gen-focusable"><span class="gen-btn__label">${s.kind === "danger" ? "Retry" : "View"}</span></button></div>`
        : "";
    const close = `<button class="gen-btn gen-btn--subtle gen-btn--icon gen-btn--compact gen-focusable" aria-label="Close notification" data-close-toast>${icon("close", 16)}</button>`;
    return `<div class="gen-toast gen-toast--${s.kind}" role="status"><span class="gen-toast__icon" aria-hidden="true">${icon(s.kind, 20)}</span><div><p class="gen-toast__title">${copy[0]}</p><p class="gen-toast__text">${copy[1]}</p>${act}</div>${close}</div>`;
  },
};

/* ---------- Row ---------- */
const row = {
  title: "List row",
  controls: [
    {
      id: "state",
      label: "State",
      options: [
        ["resting", "Resting"],
        ["hover", "Hover"],
        ["focus", "Focus-visible"],
        ["error", "Error"],
      ],
      value: "resting",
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
      id: "status",
      label: "Status",
      options: [
        ["info", "In review"],
        ["success", "Approved"],
        ["warning", "Needs changes"],
      ],
      value: "info",
    },
  ],
  disabled: () => ({}),
  render(s) {
    const words = {
      info: "In review",
      success: "Approved",
      warning: "Needs changes",
    };
    const c = cls(
      "gen-row",
      s.intelligence === "contextual" && "gen-row--ai",
      s.state === "error" && "gen-row--error",
      stateClass[s.state],
    );
    return `<ul class="gen-list"><li><div class="${c}"><span class="gen-row__check" aria-hidden="true"></span><div class="gen-row__main"><a class="gen-row__title gen-focusable" href="#">Review request<span class="gen-sr"> REQ-1042</span></a><span class="gen-row__meta"><span class="gen-mono">REQ-1042</span><span>Updated <time class="gen-mono">09:42</time></span></span></div><div class="gen-row__trail"><span class="gen-flag gen-flag--${s.status}">${icon(s.status, 16)}${words[s.status]}</span><button class="gen-btn gen-btn--subtle gen-btn--icon gen-btn--compact gen-focusable" aria-label="More actions for Review request REQ-1042">${icon("more", 16)}</button></div></div></li></ul>`;
  },
};

export const playgrounds = { button, input, flag, toast, row };

export function defaults(pg) {
  const s = {};
  for (const c of pg.controls) s[c.id] = c.value;
  return s;
}

/* Readable markup for the code view */
const VOID = /^<(area|base|br|col|hr|img|input|link|meta|path)\b/;
export function format(html) {
  const tokens = html.replace(/>\s+</g, "><").match(/<[^>]+>|[^<]+/g) || [];
  const out = [];
  let depth = 0;
  const pad = () => "  ".repeat(Math.max(depth, 0));
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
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
      tokens[i + 1] &&
      tokens[i + 1][0] !== "<" &&
      tokens[i + 2] === `</${name}>`
    ) {
      out.push(pad() + t + tokens[i + 1].trim() + tokens[i + 2]);
      i += 2;
      continue;
    }
    out.push(pad() + t);
    if (!closed) depth++;
  }
  return out.join("\n");
}

/* Light syntax color for the code view */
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
