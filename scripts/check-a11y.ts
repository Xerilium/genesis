/*
  Runs real accessibility checks against the built site in Chrome.
  Run: pnpm docs:css && pnpm docs:build && pnpm docs:a11y
  Checks: axe (WCAG 2.2 AA) on every page and every playground state in light and dark,
  playground keyboard use, control legends, code toggle, copy status, flip, reduced motion,
  blocked-choice handling, 320px overflow, and requests to third-party hosts.
  Set A11Y_CHANNEL (default "chrome") or A11Y_EXECUTABLE to pick the browser.
*/
import { createServer } from "node:http";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

const DOCS = fileURLToPath(new URL("../docs", import.meta.url));
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".map": "application/json",
};

const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]!));
  if (path.endsWith("/")) path += "index.html";
  try {
    const body = await readFile(join(DOCS, path));
    res.writeHead(200, {
      "content-type": TYPES[extname(path)] ?? "text/plain",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

const browser = await chromium.launch({
  headless: true,
  ...(process.env.A11Y_EXECUTABLE
    ? { executablePath: process.env.A11Y_EXECUTABLE }
    : { channel: process.env.A11Y_CHANNEL ?? "chrome" }),
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  permissions: ["clipboard-read", "clipboard-write"],
});

const failures: string[] = [];
let passed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else failures.push(label);
};

const external = new Set<string>();
// @req FR:docs-site/browse.fonts
const track = (page: Page) =>
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (
      !/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(r.url()) &&
      u.protocol.startsWith("http")
    )
      external.add(u.host);
  });

/** Waits for finite animations and transitions, so axe reads final colors. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    // A transition starts on the first style pass after a change, so poll frame by frame.
    const finite = () =>
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    for (let i = 0; i < 30; i++) {
      await new Promise((done) => requestAnimationFrame(() => done(null)));
      const running = finite();
      if (!running.length) return;
      await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
    }
  });

// @req FR:docs-site/browse.access
async function axe(page: Page, selector: string | null, label: string) {
  await settle(page);
  await page.addScriptTag({ path: AXE }).catch(() => {});
  const result = await page.evaluate(async (sel) => {
    // @ts-expect-error axe is injected
    const r = await window.axe.run(sel ? { include: [sel] } : document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return r.violations.map(
      (v: { id: string; nodes: { target: unknown[] }[] }) =>
        `${v.id} x${v.nodes.length} ${JSON.stringify(v.nodes[0]?.target)}`,
    );
  }, selector);
  ok(result.length === 0, `axe ${label}: ${result.join("; ")}`);
  return result.length;
}

const setMode = (page: Page, m: "light" | "dark") =>
  page.evaluate((mode) => {
    localStorage.setItem("gen-mockup-mode", mode);
    document.documentElement.setAttribute("data-gen-mode", mode);
  }, m);

const pagePaths = [
  "",
  "foundations/color/",
  "foundations/typography/",
  "foundations/geometry/",
  "foundations/layering/",
  "foundations/motion/",
  "foundations/composition/",
  "components/actions/",
  "components/inputs/",
  "components/navigation/",
  "components/feedback/",
  "components/data/",
  "components/intelligence/",
  "components/list-row/",
  "components/head/",
  "components/split-button/",
  "components/action-menu/",
  "components/filter-pills/",
  "components/flag/",
  "components/toast/",
  "resources/principles/",
  "resources/voice/",
];

let playgroundsRun = 0;
let statesRun = 0;

for (const path of pagePaths.filter(
  (p) => !process.env.A11Y_PAGE || p === process.env.A11Y_PAGE,
)) {
  const page = await context.newPage();
  track(page);
  await page.goto(`${base}/${path}`, { waitUntil: "networkidle" });

  for (const mode of ["light", "dark"] as const) {
    await setMode(page, mode);
    await page.waitForTimeout(150);
    await axe(page, null, `page /${path} ${mode}`);
  }
  await setMode(page, "dark");

  // @req FR:docs-site/browse.responsive
  await page.setViewportSize({ width: 320, height: 800 });
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  ok(overflow <= 0, `overflow at 320px on /${path}: ${overflow}px`);
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const key of await page.$$eval("[data-playground]", (els) =>
    els.map((e) => (e as HTMLElement).dataset.playground!),
  )) {
    playgroundsRun++;
    const pg = page.locator(`[data-playground="${key}"]`);
    await pg.scrollIntoViewIfNeeded();

    // @req FR:docs-playground/play-access.names
    // Legends name every control group.
    const legends = await pg
      .locator("form fieldset")
      .evaluateAll((fs) =>
        fs.map((f) => f.querySelector("legend")?.textContent?.trim() ?? ""),
      );
    ok(
      legends.length > 0 && legends.every(Boolean),
      `/${path} ${key}: a control group has no legend`,
    );

    // One-factor sweep: every enabled option of every control, in both stage themes.
    const controls = await pg
      .locator("form fieldset[data-control]")
      .evaluateAll((fs) =>
        fs.map((f) => ({
          id: (f as HTMLElement).dataset.control!,
          values: Array.from(f.querySelectorAll("input")).map(
            (i) => (i as HTMLInputElement).value,
          ),
        })),
      );
    // Entrance animations would leave text half faded when axe reads it.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const theme of ["light", "dark"] as const) {
      await pg.locator(`input[name="${key}-theme"][value="${theme}"]`).check();
      for (const c of controls) {
        for (const v of c.values) {
          const input = pg.locator(
            `input[name="${key}-${c.id}"][value="${v}"]`,
          );
          if (await input.isDisabled()) continue;
          await input.check();
          statesRun++;
          const stage = await pg.locator("[data-stage]").innerHTML();
          ok(
            stage.trim().length > 0,
            `/${path} ${key} ${c.id}=${v}: empty stage`,
          );
          await axe(
            page,
            `[data-playground="${key}"]`,
            `/${path} ${key} ${c.id}=${v} ${theme}`,
          );
        }
        await pg.locator(`input[name="${key}-${c.id}"]`).first().check();
      }
    }
    await pg.locator(`input[name="${key}-theme"][value="auto"]`).check();
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // @req FR:docs-playground/play-access.keyboard
    // @req FR:docs-playground/play.update
    // Keyboard: arrow keys move a radio group and update the stage.
    const first = controls[0]!;
    const radio = pg.locator(`input[name="${key}-${first.id}"]`).first();
    await radio.check();
    await radio.focus();
    const before = await pg.locator("[data-stage]").innerHTML();
    await page.keyboard.press("ArrowDown");
    const picked = await pg
      .locator(`input[name="${key}-${first.id}"]:checked`)
      .getAttribute("value");
    ok(
      picked === first.values[1],
      `/${path} ${key}: arrow key did not move ${first.id}`,
    );
    const after = await pg.locator("[data-stage]").innerHTML();
    ok(before !== after, `/${path} ${key}: stage did not update on arrow key`);
    await radio.check();

    // @req FR:docs-playground/code.view.toggle
    // @req FR:docs-playground/code.copy.status
    // @req FR:docs-playground/code.flip
    // Code toggle, copy status, flip.
    const toggle = pg.locator("[data-code-toggle]");
    const was = await toggle.getAttribute("aria-expanded");
    await toggle.focus();
    await page.keyboard.press("Enter");
    ok(
      (await toggle.getAttribute("aria-expanded")) !== was,
      `/${path} ${key}: code toggle did not flip aria-expanded`,
    );
    await toggle.click();
    await pg.locator("[data-code-copy]").click();
    await page.waitForTimeout(150);
    const status = await page
      .locator('[role="status"].gen-sr')
      .allTextContents();
    ok(
      status.some((t) => /copied/i.test(t)),
      `/${path} ${key}: no copy confirmation in a status region`,
    );
    const flip = pg.locator("[data-flip]");
    if (await flip.count()) {
      const pressed = await flip.getAttribute("aria-pressed");
      await flip.click();
      ok(
        (await flip.getAttribute("aria-pressed")) !== pressed,
        `/${path} ${key}: flip did not set aria-pressed`,
      );
      await flip.click();
    }

    // @req FR:docs-playground/play-access.motion
    // @req FR:docs-site/browse.access.motion
    // Reduced motion: no infinite animation on the stage.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const state of key === "button" ? ["busy"] : []) {
      await pg.locator(`input[name="button-state"][value="${state}"]`).check();
      await pg
        .locator('input[name="button-intelligence"][value="hero"]')
        .check()
        .catch(() => {});
    }
    await page.waitForTimeout(100);
    const moving = await pg
      .locator("[data-stage]")
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter(
              (a) =>
                a.effect?.getComputedTiming().iterations === Infinity &&
                (a.effect?.getComputedTiming().duration as number) > 1,
            ).length,
      );
    ok(
      moving === 0,
      `/${path} ${key}: ${moving} infinite animation(s) under reduced motion`,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await page.close();
}

// Mockup pages: only the third-party request check applies.
{
  const page = await context.newPage();
  track(page);
  for (const f of readdirSync(join(DOCS, "mockups")).filter((n) =>
    n.endsWith(".html"),
  )) {
    await page.goto(`${base}/mockups/${f}`, { waitUntil: "networkidle" });
    const fonts = await page.evaluate(() =>
      document.fonts.check('16px "Geist Variable"'),
    );
    ok(fonts, `mockups/${f}: Geist Variable did not load`);
  }
  await page.close();
}

// @req FR:docs-playground/controls.blocked
// @req FR:docs-playground/controls.blocked.note
// @req FR:docs-playground/controls.blocked.normalize
// Blocked choices: a ruled-out option is disabled, explained, and rendered neutral.
{
  const page = await context.newPage();
  track(page);
  await page.goto(`${base}/components/actions/`, { waitUntil: "networkidle" });
  const pg = page.locator('[data-playground="button"]');
  await pg.locator('input[name="button-intelligence"][value="hero"]').check();
  await pg.locator('input[name="button-intent"][value="danger"]').check();
  const off = await pg
    .locator('fieldset[data-control="intelligence"] input')
    .evaluateAll((is) => is.every((i) => (i as HTMLInputElement).disabled));
  const note = (
    await pg
      .locator('fieldset[data-control="intelligence"] [data-note]')
      .textContent()
  )?.trim();
  const html = await pg.locator("[data-stage]").innerHTML();
  ok(off, "blocked: intelligence group not disabled for danger");
  ok(Boolean(note), "blocked: no reason beside the disabled group");
  ok(
    !/gen-btn--hero|gen-btn--ctx/.test(html),
    "blocked: ruled-out option not rendered neutral",
  );
  await page.close();
}

// Blocked values: an applied pill rules out two states and explains why.
{
  const page = await context.newPage();
  track(page);
  await page.goto(`${base}/components/filter-pills/`, {
    waitUntil: "networkidle",
  });
  const pg = page.locator('[data-playground="pill"]');
  await pg.locator('input[name="pill-state"][value="pressed"]').check();
  await pg.locator('input[name="pill-form"][value="applied"]').check();
  const blocked = await pg
    .locator(
      'input[name="pill-state"][value="pressed"], input[name="pill-state"][value="disabled"]',
    )
    .evaluateAll((is) => is.every((i) => (i as HTMLInputElement).disabled));
  const open = await pg
    .locator('input[name="pill-state"][value="hover"]')
    .isEnabled();
  const note = (
    await pg.locator('fieldset[data-control="state"] [data-note]').textContent()
  )?.trim();
  const html = await pg.locator("[data-stage]").innerHTML();
  ok(blocked && open, "blocked: applied pill did not block two states only");
  ok(Boolean(note), "blocked: no reason beside the blocked pill states");
  ok(
    html.includes("gen-pill--applied") && !html.includes("aria-pressed"),
    "blocked: pressed not rendered neutral for an applied pill",
  );
  await page.close();
}
/**
 * Home story in a real browser: chapters, rail, pause, live embeds, copy,
 * light and dark mode, 390px width, and reduced motion.
 * @req FR:docs-story/story.mode, FR:docs-story/story.reveal.motion, FR:docs-story/embed.motion, FR:docs-story/story.responsive
 */
async function checkHome() {
  const page = await context.newPage();
  track(page);
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const chapters = await page.locator("[data-ch]").count();
  ok(chapters === 9, `home: expected 9 chapters, found ${chapters}`);
  ok(
    (await page.locator(".st-rail__a").count()) === chapters,
    "home: rail does not link every chapter",
  );
  const noLink = await page
    .locator("[data-ch]")
    .evaluateAll(
      (els) => els.filter((e) => !e.querySelector(".st-ch__go a[href]")).length,
    );
  ok(noLink === 0, `home: ${noLink} chapter(s) without a reference link`);
  const words = await page
    .locator("[data-ch]")
    .evaluateAll((els) =>
      els.map((e) =>
        Math.max(
          ...Array.from(e.querySelectorAll(".st-ch__head p, .st-ch__lede")).map(
            (p) => (p.textContent ?? "").trim().split(/\s+/).length,
          ),
        ),
      ),
    );
  ok(
    words.every((n) => n <= 60),
    "home: a chapter holds more than 60 words of text",
  );
  const pause = page.locator("[data-pause]");
  await pause.click();
  ok(
    (await pause.getAttribute("aria-pressed")) === "true",
    "home: pause did not set aria-pressed",
  );
  await pause.click();
  // Intelligence embed: switch state, then axe the section in both modes.
  await page.locator('input[name="st-state"][value="working"]').check();
  ok(
    (await page.locator("#intelligence [aria-busy=true]").count()) > 0,
    "home: working state shows no busy action",
  );
  await page.locator('input[name="st-intel"][value="none"]').check();
  await page.locator('input[name="st-theme"][value="light"]').check();
  await page.locator('input[name="st-material"][value="solid"]').check();
  await page.locator('input[name="st-flux"][value="ambient"]').check();
  for (const mode of ["dark", "light"] as const) {
    await setMode(page, mode);
    await page.waitForTimeout(500);
    await axe(page, null, `home after embed changes ${mode}`);
  }
  // Workflow: select a request and approve it.
  await page.locator('input[name="st-intel"][value="contextual"]').check();
  await page.locator("[data-req-list] .gen-row__title").nth(1).click();
  ok(
    (await page.locator("[data-req-id]").textContent())?.trim() === "REQ-1041",
    "home: selecting a request did not update the detail",
  );
  await page.locator(".st-win__detail .gen-btn").first().click();
  ok(
    /approved/i.test(
      (await page.locator("[data-req-toast]").textContent()) ?? "",
    ),
    "home: approve shows no toast",
  );
  // Copy button reports to a status region.
  await page.locator("[data-copy=cd-css]").click();
  await page.waitForTimeout(150);
  ok(
    (await page.locator('[role="status"].gen-sr').allTextContents()).some((t) =>
      /copied/i.test(t),
    ),
    "home: copy shows no confirmation",
  );
  // Reduced motion: no infinite animation anywhere on the page.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('input[name="st-state"][value="working"]').check();
  const moving = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.effect?.getComputedTiming().iterations === Infinity &&
            (a.effect?.getComputedTiming().duration as number) > 1,
        ).length,
  );
  ok(
    moving === 0,
    `home: ${moving} infinite animation(s) under reduced motion`,
  );
  // Narrow screen: every set piece stays inside a 390px viewport.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.reload({ waitUntil: "networkidle" });
  const wide = await page.locator(".st-ch__set").evaluateAll(
    (els) =>
      els.filter((e) => {
        const r = e.getBoundingClientRect();
        return r.left < -1 || r.right > innerWidth + 1;
      }).length,
  );
  ok(wide === 0, `home: ${wide} set piece(s) wider than 390px`);
  const spill = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  ok(spill <= 0, `home: page scrolls sideways at 390px by ${spill}px`);
  await page.close();
}
await checkHome();

ok(
  external.size === 0,
  `requests to third-party hosts: ${[...external].join(", ")}`,
);

await browser.close();
server.close();

console.log(
  `pages: ${pagePaths.length}  playgrounds: ${playgroundsRun}  playground states: ${statesRun}`,
);
console.log(`checks passed: ${passed}  failed: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
