#!/usr/bin/env node
'use strict';

// Checks that the demo site's controls a person must read stay readable: the links and buttons of the top bar and the
// tools of a card, at a contrast of at least 4.5:1 against what is behind them (WCAG's level for normal text), in
// light mode and, on AdminLTE 4, in dark mode too (data-bs-theme="dark", switched with the page's own switcher).
//
// The accessibility audit (axe) cannot judge them: their glyphs are aria-hidden (their name is their aria-label), so
// axe's colour rule leaves them out. This check reads the colour a person sees: the text colour with its transparency
// laid over the first opaque background behind it.
//
// Usage: node tests/check-contrast.js   (the site of cucumber.js, or LAUNCH_URL, must be up)

const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { chromium } = require(require.resolve('playwright', { paths: [require.resolve('webship-js/package.json', { paths: [ROOT] })] }));

const base = (process.env.LAUNCH_URL || require(path.join(ROOT, 'cucumber.js')).default.worldParameters.launchUrl).replace(/\/$/, '');
const MIN = 4.5;
const CONTROLS = [
  '.app-header .nav-link, .main-header .nav-link',
  '.card-tools .btn-tool',
];

function measure() {
  const parse = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = ({ r, g, b }) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const behind = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (c.a > 0.5) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0; };
  return (selectors) => selectors.flatMap((sel) => Array.from(document.querySelectorAll(sel)).filter(visible).map((el) => {
    const t = parse(getComputedStyle(el).color);
    const bg = behind(el);
    const a = t.a * Number(getComputedStyle(el).opacity || 1);
    const fg = { r: t.r * a + bg.r * (1 - a), g: t.g * a + bg.g * (1 - a), b: t.b * a + bg.b * (1 - a) };
    const l1 = lum(fg);
    const l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const name = el.getAttribute('aria-label') || el.textContent.replace(/\s+/g, ' ').trim();
    return { name, ratio: Math.round(ratio * 100) / 100, color: getComputedStyle(el).color };
  }));
}

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  let checked = 0;
  try {
    for (const page of ['index.html', 'cards.html']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p = await ctx.newPage();
      await p.goto(`${base}/${page}`);
      const modes = (await p.locator('[data-bs-theme-value="dark"]').count()) ? ['light', 'dark'] : ['light'];
      for (const mode of modes) {
        if (modes.length > 1) {
          await p.locator('#bd-theme').click();
          await p.locator(`[data-bs-theme-value="${mode}"]`).click();
          await p.waitForFunction((m) => document.documentElement.getAttribute('data-bs-theme') === m, mode);
          await p.keyboard.press('Escape');
          // The page's colours move to the new mode with a transition: measure them once nothing moves any more.
          await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
        }
        const results = await p.evaluate(`(${measure.toString()})()(${JSON.stringify(CONTROLS)})`);
        for (const r of results) {
          checked += 1;
          if (r.ratio < MIN) problems.push(`${page} (${mode} mode): "${r.name}" at ${r.ratio}:1 (its colour ${r.color})`);
        }
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  if (!checked) {
    console.error(`No control of the top bar or of a card's tools was found on ${base}.`);
    process.exit(1);
  }
  if (problems.length) {
    console.error(`${problems.length} control(s) under ${MIN}:1, of ${checked}:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`${checked} controls of the top bar and of the cards' tools, each at ${MIN}:1 or more against what is behind them.`);
})();
