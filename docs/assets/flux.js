/*
  Flux: procedural ribbons of living computational energy.
  Independent currents change shape, direction, density, speed, and luminosity.
  Respects prefers-reduced-motion (one still frame) and pauses while offscreen.
  Levels share one motion contract:
    living   procedural ribbons with independent, evolving currents
    ambient  slow gradient drift; chosen on constrained devices or by option
*/
const STOPS = ["#00c8ff", "#3b7bff", "#7a4dff", "#c64dff"];
const seed = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function startFlux(canvas, options = {}) {
  const ctx = canvas.getContext("2d");
  const cfg = {
    count: 5,
    alpha: 0.4,
    scale: 0.4,
    speed: 1,
    amp: 1,
    level: "auto",
    ...options,
  };
  const constrained = () =>
    (navigator.hardwareConcurrency ?? 8) <= 2 ||
    (navigator.deviceMemory ?? 8) <= 2;
  const ambient = () =>
    cfg.level === "ambient" || (cfg.level === "auto" && constrained());
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0;
  let h = 0;
  let raf = 0;
  let t = seed(7) * 100;
  let last = 0;
  let visible = false;
  let paused = false;
  const ribbons = Array.from({ length: 9 }, (_, i) => ({
    y: 0.18 + 0.64 * seed(i + 1),
    a: [
      0.1 + 0.12 * seed(i + 11),
      0.05 + 0.08 * seed(i + 21),
      0.02 + 0.05 * seed(i + 31),
    ],
    k: [
      0.6 + 1.1 * seed(i + 41),
      1.3 + 1.7 * seed(i + 51),
      2.4 + 2.2 * seed(i + 61),
    ],
    s: [
      (seed(i + 71) - 0.5) * 0.5,
      (seed(i + 81) - 0.5) * 0.8,
      (seed(i + 91) - 0.5) * 1.1,
    ],
    p: [seed(i + 101) * 6.28, seed(i + 111) * 6.28, seed(i + 121) * 6.28],
    th: 0.05 + 0.1 * seed(i + 131),
    ts: 0.12 + 0.2 * seed(i + 141),
    rot: Math.floor(seed(i + 151) * 4),
    al: 0.6 + 0.4 * seed(i + 161),
  }));

  function size() {
    const r = canvas.getBoundingClientRect();
    w = Math.max(2, Math.round(r.width * cfg.scale));
    h = Math.max(2, Math.round(r.height * cfg.scale));
    canvas.width = w;
    canvas.height = h;
    draw(t);
  }

  function draw(time) {
    const light =
      document.documentElement.getAttribute("data-gen-mode") === "light";
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    // Light surfaces need more pigment to read; dark surfaces add light.
    const gain = light ? 1.7 : 1;
    if (ambient()) {
      const g = ctx.createLinearGradient(
        w * (0.5 + 0.5 * Math.sin(time * 0.05 * cfg.speed)),
        0,
        w * (1.5 + 0.5 * Math.cos(time * 0.04 * cfg.speed)),
        h,
      );
      STOPS.forEach((c, i) => g.addColorStop(i / 3, c));
      ctx.fillStyle = g;
      ctx.globalAlpha = Math.min(1, cfg.alpha * 0.45 * gain);
      ctx.fillRect(0, h * 0.25, w, h * 0.5);
      ctx.globalAlpha = 1;
      return;
    }
    const N = 40;
    for (let i = 0; i < Math.min(cfg.count, ribbons.length); i++) {
      const r = ribbons[i];
      const top = [];
      const bot = [];
      for (let n = 0; n <= N; n++) {
        const u = n / N;
        let y = r.y;
        for (let j = 0; j < 3; j++)
          y +=
            r.a[j] *
            cfg.amp *
            Math.sin(u * r.k[j] * 6.283 + time * r.s[j] * cfg.speed + r.p[j]);
        const th =
          r.th *
          (0.65 + 0.35 * Math.sin(u * 3.1 + time * r.ts * cfg.speed + r.p[0])) *
          (0.5 + 0.5 * Math.sin(u * 3.14159));
        top.push([u * w * 1.2 - w * 0.1, (y - th / 2) * h]);
        bot.push([u * w * 1.2 - w * 0.1, (y + th / 2) * h]);
      }
      const g = ctx.createLinearGradient(0, 0, w, 0);
      for (let s = 0; s < 4; s++) g.addColorStop(s / 3, STOPS[(s + r.rot) % 4]);
      ctx.fillStyle = g;
      ctx.globalAlpha =
        Math.min(1, cfg.alpha * gain) *
        r.al *
        (0.7 + 0.3 * Math.sin(time * 0.17 * cfg.speed + r.p[1]));
      ctx.beginPath();
      top.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let n = bot.length - 1; n >= 0; n--)
        ctx.lineTo(bot[n][0], bot[n][1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = 0;
    if (!visible || paused || reduce.matches || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    t += dt;
    draw(t);
    raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && visible && !paused && !reduce.matches && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    kick();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", kick);
  reduce.addEventListener("change", () => (reduce.matches ? draw(t) : kick()));
  new MutationObserver(() => draw(t)).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-gen-mode"],
  });
  size();

  return {
    set(next) {
      Object.assign(cfg, next);
      draw(t);
    },
    pause(on) {
      paused = on;
      if (on && raf) (cancelAnimationFrame(raf), (raf = 0));
      kick();
    },
  };
}
