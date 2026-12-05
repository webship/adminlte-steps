'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions and no hooks. It holds the plumbing the steps use, and that a
// project can require for its own steps: the wait budgets, the poll on the page, the page side's library (finding a
// component of the dashboard by the name a person reads and reading its state), clicks, and the failure messages.
//
// AdminLTE adds a few components to Bootstrap: the sidebar and its toggle, the tree menu of the sidebar, a card's
// tools, a chat's contacts pane, full screen and (on 4) the color mode. Its script moves them: the sidebar slides,
// a tree menu's submenu slides open, a card's body slides shut, a card fades away when removed. The steps wait for
// the component's end state (its classes, its ARIA, what is drawn) AND for the movement to be over: no CSS
// transition or animation running in it, no jQuery animation (AdminLTE 3.2 slides with jQuery), no slide still
// written in its inline style, its box the same at two looks in a row. Never for a fixed time.
//
// The Bootstrap components inside a dashboard (dialogs, drop-down menus, tabs, alerts ...) are the Bootstrap pack's
// (@webship-js/bootstrap-steps), loaded beside this one.
//
// Everything builds on webship-js's own helpers (`friendly`, `failure`) so the steps fail the way the core webship-js
// steps do.

const webship = require('webship-js/tests/step-definitions/webship');

const { failure } = webship;

/**
 * The page side: a function that builds the library the probes of `poll` and `call` receive. It runs in the page, a
 * fresh copy at every look, so it needs no script put into the page and holds no state between looks but the boxes
 * it compares (kept on `window.__webshipLteBoxes`). An element is passed back and forth as a reference, a number it
 * keeps in a `data-webship-ref` attribute.
 */
function pageLibrary() {
  const norm = (t) => String(t === null || t === undefined ? '' : t)
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[   ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = (t) => norm(t).toLowerCase();
  const all = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function ref(el) {
    if (!el) return 0;
    let id = el.getAttribute('data-webship-ref');
    if (!id) {
      window.__webshipLteRef = (window.__webshipLteRef || 0) + 1;
      id = String(window.__webshipLteRef);
      el.setAttribute('data-webship-ref', id);
    }
    return Number(id);
  }
  function deref(r) {
    return r ? document.querySelector(`[data-webship-ref="${r}"]`) : null;
  }

  /** Drawn on the page: connected, not display none or visibility hidden, with a box. */
  function rendered(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
  }

  /** The visible text of an element. */
  function text(el) {
    return el ? norm(el.innerText !== undefined ? el.innerText : el.textContent) : '';
  }

  /** Pick the item named `name` among `items` ({ names: [...] }): exactly, without regard to case, then by its start. */
  function pick(items, name) {
    const want = norm(name);
    const wantLow = want.toLowerCase();
    return items.find((i) => i.names.some((n) => norm(n) === want))
      || items.find((i) => i.names.some((n) => lower(n) === wantLow))
      || items.find((i) => i.names.some((n) => lower(n).startsWith(wantLow)))
      || null;
  }

  const version = () => (document.querySelector('.app-wrapper, .app-sidebar') ? 4 : (document.querySelector('.wrapper, .main-sidebar') ? 3 : 0));

  /**
   * Is the element still moving? A CSS transition or animation running in it (or in what it holds), a jQuery
   * animation (3.2 slides with jQuery), a slide written in its inline style (4's tree menu animates height in the
   * style attribute), or its box not the same as at the last look.
   */
  function moving(el, key) {
    if (!el || !el.isConnected) return false;
    try {
      if (el.getAnimations({ subtree: true }).some((a) => a.playState === 'running')) return true;
    } catch (e) { /* an old browser: the other signs remain */ }
    const $ = window.jQuery;
    if ($ && $.fn && ($(el).is(':animated') || $(el).find(':animated').length)) return true;
    for (const n of [el, ...all('.nav-treeview, .card-body, .card-footer', el)]) {
      const st = n.getAttribute && n.getAttribute('style');
      if (st && /overflow:\s*hidden/.test(st) && /height:/.test(st)) return true;
    }
    if (/\b(collapsing-card|expanding-card|hold-transition)\b/.test(el.className)) return true;
    const boxes = window.__webshipLteBoxes || (window.__webshipLteBoxes = {});
    const r = el.getBoundingClientRect();
    const box = [r.left, r.top, r.width, r.height].map((v) => Math.round(v)).join(',');
    const k = key || String(ref(el));
    const was = boxes[k];
    boxes[k] = box;
    return was !== box;
  }

  // The sidebar: AdminLTE 4's .app-sidebar, 3.2's .main-sidebar; its toggle is [data-lte-toggle="sidebar"] (4) or
  // [data-widget="pushmenu"] (3.2).
  function sidebar() {
    return document.querySelector('.app-sidebar, .main-sidebar');
  }
  function sidebarToggle() {
    return all('[data-lte-toggle="sidebar"], [data-widget="pushmenu"]').find(rendered) || null;
  }
  /** Is the element the one a click at its centre reaches (not covered by another, such as an open sidebar)? */
  function reachable(el) {
    if (!el || !rendered(el)) return false;
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (hit === el || el.contains(hit));
  }

  /** A point beside the open sidebar a person clicks to close it on a narrow screen (its overlay), or null. */
  function besideSidebar() {
    const el = sidebar();
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.right >= window.innerWidth - 20) return null;
    const x = Math.round(r.right + (window.innerWidth - r.right) / 2);
    const y = Math.round(window.innerHeight / 2);
    const hit = document.elementFromPoint(x, y);
    return hit && !el.contains(hit) ? { x, y } : null;
  }

  function sidebarState() {
    const el = sidebar();
    if (!el) return { missing: true };
    const r = el.getBoundingClientRect();
    const body = document.body;
    const toggle = sidebarToggle();
    // Expanded: the sidebar is drawn at its full width inside the window (collapsed, it is out of the window, or
    // 3.2's mini sidebar of icons, under 120 pixels).
    const expanded = rendered(el) && r.right > 120 && r.width > 120 && r.left > -10;
    return {
      expanded, width: Math.round(r.width), left: Math.round(r.left), windowWidth: window.innerWidth,
      classes: norm(body.className), toggle: toggle ? ref(toggle) : 0, toggleReachable: reachable(toggle), moving: moving(el, 'sidebar'),
    };
  }

  // The tree menu: the items of the sidebar's menu ([data-lte-toggle="treeview"] on 4, [data-widget="treeview"] on
  // 3.2), named by the text of their link (its <p>, without the arrow). An item with a submenu (.nav-treeview) opens
  // and closes; any item can be active (its link's class active).
  function menuItems() {
    return all('[data-lte-toggle="treeview"] .nav-item, [data-widget="treeview"] .nav-item, .sidebar-menu .nav-item, .nav-sidebar .nav-item').map((li) => {
      const a = li.querySelector(':scope > .nav-link');
      const p = a && a.querySelector('p');
      let name = '';
      if (p) name = Array.from(p.childNodes).filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !/\b(nav-arrow|right|badge)\b/.test(n.className))).map((n) => n.textContent).join(' ');
      else if (a) name = a.textContent;
      return { ref: ref(li), names: [norm(name), a ? norm(a.getAttribute('aria-label') || '') : ''].filter(Boolean) };
    }).filter((x, i, arr) => arr.findIndex((y) => y.ref === x.ref) === i);
  }
  function menuItemState(r) {
    const li = deref(r);
    if (!li) return { gone: true };
    const a = li.querySelector(':scope > .nav-link');
    const sub = li.querySelector(':scope > .nav-treeview');
    const aria = a ? a.getAttribute('aria-expanded') : null;
    return {
      hasSub: !!sub, open: li.classList.contains('menu-open'), subShown: rendered(sub), active: !!a && a.classList.contains('active'),
      aria: aria === null ? '' : aria, ariaAgrees: aria === null || !sub || (aria === 'true') === li.classList.contains('menu-open'),
      link: a ? ref(a) : 0, classes: norm(li.className), moving: moving(li), drawn: rendered(li),
    };
  }

  // Cards: .card, named by its .card-title; its tools are [data-lte-toggle="card-collapse|card-maximize|card-remove"]
  // (4) or [data-card-widget="collapse|maximize|remove"] (3.2).
  function cards() {
    return all('.card').map((c) => {
      const t = c.querySelector(':scope > .card-header .card-title');
      return { ref: ref(c), names: [t ? text(t) || norm(t.textContent) : ''].filter(Boolean) };
    }).filter((c) => c.names.length);
  }
  function cardTool(r, tool) {
    const c = deref(r);
    if (!c) return 0;
    const t = c.querySelector(`:scope > .card-header [data-lte-toggle="card-${tool}"], :scope > .card-header [data-card-widget="${tool}"]`);
    return t ? ref(t) : 0;
  }
  function cardState(r) {
    const c = deref(r);
    if (!c || !c.isConnected) return { gone: true, shown: false };
    const bodyEl = c.querySelector(':scope > .card-body');
    return {
      shown: rendered(c), collapsed: c.classList.contains('collapsed-card') && !rendered(bodyEl), maximized: c.classList.contains('maximized-card'),
      bodyShown: rendered(bodyEl), classes: norm(c.className), moving: moving(c), text: text(c),
      tools: ['collapse', 'maximize', 'remove'].filter((t) => cardTool(r, t)),
    };
  }

  // A chat: .direct-chat, named by its card's title; its contacts pane opens with direct-chat-contacts-open, from its
  // [data-lte-toggle="chat-pane"] (4) or [data-widget="chat-pane-toggle"] (3.2).
  function chats() {
    return all('.direct-chat').map((c) => {
      const t = c.querySelector('.card-title');
      return { ref: ref(c), names: [t ? norm(t.textContent) : ''].filter(Boolean) };
    }).filter((c) => c.names.length);
  }
  function chatState(r) {
    const c = deref(r);
    if (!c) return { gone: true };
    const pane = c.querySelector('.direct-chat-contacts');
    const toggle = c.querySelector('[data-lte-toggle="chat-pane"], [data-widget="chat-pane-toggle"]');
    let paneVisible = false;
    if (pane && rendered(pane)) {
      const pr = pane.getBoundingClientRect();
      const cr = (pane.parentElement || c).getBoundingClientRect();
      paneVisible = pr.left < cr.right - 10 && pr.right > cr.left + 10;
    }
    return { open: c.classList.contains('direct-chat-contacts-open'), paneVisible, toggle: toggle ? ref(toggle) : 0, classes: norm(c.className), moving: moving(pane || c) };
  }

  // Full screen: the page's own toggle, [data-lte-toggle="fullscreen"] (4) or [data-widget="fullscreen"] (3.2).
  function fullscreenToggle() {
    return all('[data-lte-toggle="fullscreen"], [data-widget="fullscreen"]').find(rendered) || null;
  }
  function fullscreenState() {
    const t = fullscreenToggle();
    return { on: !!document.fullscreenElement, toggle: t ? ref(t) : 0 };
  }

  // The color mode (AdminLTE 4): the buttons [data-bs-theme-value], the mode applied as data-bs-theme on <html>.
  function colorButtons() {
    return all('[data-bs-theme-value]').map((b) => ({ ref: ref(b), value: b.getAttribute('data-bs-theme-value'), names: [norm(b.textContent), b.getAttribute('data-bs-theme-value'), b.getAttribute('aria-label') || ''].filter(Boolean), pressed: b.getAttribute('aria-pressed') === 'true' || b.classList.contains('active') }));
  }
  function colorState() {
    let settled = true;
    try { settled = document.getAnimations().every((x) => x.playState !== 'running'); } catch (e) { /* an old browser */ }
    return { theme: document.documentElement.getAttribute('data-bs-theme') || '', settled, buttons: colorButtons().map((b) => ({ value: b.value, name: b.names[0], pressed: b.pressed })) };
  }
  /** The control that shows a hidden color button: the toggle of the drop-down menu it sits in. */
  function dropdownToggleOf(r) {
    const b = deref(r);
    if (!b) return 0;
    const menu = b.closest('.dropdown-menu');
    const holder = menu && menu.parentElement;
    const t = holder && holder.querySelector('[data-bs-toggle="dropdown"], [data-toggle="dropdown"]');
    return t && rendered(t) ? ref(t) : 0;
  }

  /** The style sheets the page loads, by their addresses. */
  function styleSheets() {
    return all('link[rel~="stylesheet"][href]').map((l) => l.href);
  }

  return {
    norm, lower, ref, deref, rendered, text, pick, version, moving, reachable, besideSidebar, sidebar, sidebarToggle, sidebarState, menuItems,
    menuItemState, cards, cardTool, cardState, chats, chatState, fullscreenToggle, fullscreenState, colorButtons,
    colorState, dropdownToggleOf, styleSheets,
  };
}

const LIBRARY = pageLibrary.toString();

/**
 * The per-assertion wait budget: `minWaitTime.page` from cucumber.js, at least 10 seconds. Kept below webship-js's
 * 45 second step timeout. COMPONENT_WAIT_MS sets it outright (the run of the assertions that must fail uses a short
 * one: each of them waits its whole budget).
 *
 * @param {object} world
 * @returns {number}
 */
function budget(world) {
  const fixed = Number(process.env.COMPONENT_WAIT_MS);
  if (Number.isFinite(fixed) && fixed > 0) return Math.min(fixed, 40000);
  const page = world && world.minWaitTime && world.minWaitTime.page;
  return Math.min(Math.max(page || 0, 10000), 40000);
}

/** White space collapsed, typographic quotes made plain: the way the page side compares texts. */
function norm(text) {
  return String(text === null || text === undefined ? '' : text)
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[   ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A list for a failure message: `"a", "b"` or `(none)`. */
function listed(values, max) {
  const items = [...new Set((values || []).map(norm).filter(Boolean))];
  const limit = max || 12;
  if (!items.length) return '(none)';
  const shown = items.slice(0, limit).map((v) => `"${v}"`).join(', ');
  return items.length > limit ? `${shown} and ${items.length - limit} more` : shown;
}

/** Shorten a text for a message. */
function excerpt(text, max) {
  const clean = norm(text);
  const limit = max || 160;
  return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run a function of the page side's library: `call(world, 'sidebarState')`.
 *
 * @returns {Promise<*>}
 */
async function call(world, name, ...args) {
  return world.page.evaluate(([lib, fn, list]) => {
    // eslint-disable-next-line no-new-func
    const L = (new Function(`return (${lib})`))()();
    return L[fn](...list);
  }, [LIBRARY, name, args]);
}

/**
 * Look at the page every 50 ms, from Node (a timer in the page would be counted by webship-js as pending work), until
 * `probe` returns a value with `done: true` or the time is up. The probe runs in the page with `lib` (the page side's
 * library) and `arg`. Returns the last value it gave.
 *
 * @param {object} world
 * @param {Function} probe - (lib, arg) => ({ done, ... }), run in the page.
 * @param {*} arg
 * @param {number} timeout
 * @returns {Promise<object>}
 */
async function poll(world, probe, arg, timeout) {
  const deadline = Date.now() + timeout;
  const source = probe.toString();
  let last = { done: false };
  for (;;) {
    let value;
    try {
      value = await world.page.evaluate(([lib, src, a]) => {
        // eslint-disable-next-line no-new-func
        const L = (new Function(`return (${lib})`))()();
        // eslint-disable-next-line no-new-func
        return (new Function(`return (${src})`))()(L, a);
      }, [LIBRARY, source, arg]);
    } catch (e) {
      value = { done: false, error: e.message };
    }
    if (value && typeof value === 'object') last = value;
    if (last.done || Date.now() >= deadline) return last;
    await sleep(50);
  }
}

/** A locator of an element the page side holds a reference to. */
function locatorOf(world, ref) {
  return world.page.locator(`[data-webship-ref="${ref}"]`);
}

/** Click an element by its reference, as a person would. */
async function clickRef(world, ref, what) {
  try {
    await locatorOf(world, ref).click({ timeout: budget(world) });
  } catch (e) {
    throw failure(world.page, `Could not click ${what}.`, { found: excerpt(e.message.split('\n')[0], 200), hint: 'it must be visible and enabled, and not covered by another element.' });
  }
}

/**
 * Find a component by its name, waiting for it to be on the page; fails with the names that are there.
 *   resolve(world, 'cards', 'Sales', 'card')
 *
 * @returns {Promise<number>} the reference of the component.
 */
async function resolve(world, list, name, noun, hint) {
  const result = await poll(world, (lib, a) => { const items = lib[a.list](); const hit = lib.pick(items, a.name); return { done: !!hit, ref: hit ? hit.ref : 0, names: items.map((i) => i.names[0]) }; }, { list, name }, budget(world));
  if (result.ref) return result.ref;
  throw failure(world.page, `Expected a ${noun} "${name}" on the page, but there is none.`, {
    found: `the ${noun}s on the page: ${listed(result.names)}`,
    hint,
  });
}

module.exports = {
  budget, norm, listed, excerpt, sleep, call, poll, locatorOf, clickRef, resolve, failure, pageLibrary,
};
