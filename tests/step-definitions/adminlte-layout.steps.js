'use strict';

// The frame of a dashboard: the sidebar and its toggle, full screen, the color mode (AdminLTE 4) and the theme's
// style sheet. AdminLTE's script moves the sidebar (a 0.3 second slide); the steps wait for its end state and the end
// of the slide.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./adminlte-helpers');

function describeSidebar(s) {
  return `it is ${s.expanded ? 'expanded' : 'collapsed'} (${s.width} pixels wide at ${s.left} pixels from the left, in a window ${s.windowWidth} pixels wide; the page's classes "${s.classes}")`;
}

async function sidebarTo(world, want) {
  return h.poll(world, (lib, a) => { const s = lib.sidebarState(); return { done: !s.missing && s.expanded === a.want && !s.moving, state: s }; }, { want }, h.budget(world));
}

/**
 * Collapse or expand the sidebar with its toggle (the button of the top bar that AdminLTE's push menu answers to) and
 * wait until it has slid to the end. On a narrow screen, where the open sidebar covers its toggle, it is collapsed
 * the way a person does: with a click beside it, on the overlay over the page. On both versions a person sees the same: expanded, the sidebar at its full width
 * with the labels of its menu; collapsed, the sidebar out of the window (AdminLTE 4, and 3.2 on a narrow screen) or
 * reduced to its strip of icons (3.2 on a wide screen). A sidebar already in that state is left as it is.
 *
 * Example #1: When I collapse the sidebar
 * Example #2: When I expand the sidebar
 * Example #3: When we collapse the sidebar
 * Example #4: When we expand the sidebar
 * Example #5: And I expand the sidebar
 */
When(/^(?:I |we )?(collapse|expand) the sidebar$/, async function (action) {
  const want = action === 'expand';
  const first = await h.poll(this, (lib) => { const s = lib.sidebarState(); return { done: !s.missing && !s.moving, state: s }; }, null, h.budget(this));
  const s = first.state || {};
  if (s.missing) {
    throw h.failure(this.page, `Could not ${action} the sidebar: the page has none.`, { hint: 'the sidebar of AdminLTE is an <aside class="app-sidebar"> (4) or <aside class="main-sidebar"> (3.2).' });
  }
  if (s.expanded === want) return;
  if (!s.toggle) {
    throw h.failure(this.page, `Could not ${action} the sidebar: no visible toggle opens and closes it.`, { hint: 'the toggle is a link or a button with data-lte-toggle="sidebar" (4) or data-widget="pushmenu" (3.2), in the top bar.' });
  }
  // On a narrow screen the open sidebar covers its own toggle: a person closes it with a click beside it, on the
  // overlay AdminLTE puts over the page.
  const beside = !want && !s.toggleReachable ? await h.call(this, 'besideSidebar') : null;
  if (beside) await this.page.mouse.click(beside.x, beside.y);
  else await h.clickRef(this, s.toggle, 'the toggle of the sidebar');
  const result = await sidebarTo(this, want);
  if (result.done) return;
  throw h.failure(this.page, `Expected the sidebar to be ${want ? 'expanded' : 'collapsed'} after its toggle was clicked, but ${describeSidebar(result.state || {})}.`, {
    hint: 'check that the page loads AdminLTE\'s script ("adminlte.min.js") after Bootstrap\'s (and jQuery\'s, on 3.2).',
  });
});

/**
 * The sidebar is expanded (drawn at its full width inside the window, the labels of its menu shown) or collapsed (out
 * of the window, or reduced to 3.2's strip of icons), and has stopped moving. The same on both versions; a narrow
 * window starts with the sidebar collapsed.
 *
 * Example #1: Then the sidebar should be expanded
 * Example #2: Then the sidebar should be collapsed
 * Example #3: And the sidebar should be collapsed
 * Example #4: But the sidebar should be expanded
 * Example #5: Then the sidebar should be collapsed
 */
Then(/^the sidebar should be (expanded|collapsed)$/, async function (wanted) {
  const result = await sidebarTo(this, wanted === 'expanded');
  if (result.done) return;
  const s = result.state || {};
  if (s.missing) throw h.failure(this.page, `Expected the sidebar to be ${wanted}, but the page has none.`, { hint: 'the sidebar of AdminLTE is an <aside class="app-sidebar"> (4) or <aside class="main-sidebar"> (3.2).' });
  throw h.failure(this.page, `Expected the sidebar to be ${wanted}, but ${describeSidebar(s)}.`, {
    hint: wanted === 'expanded' ? 'expand it first: When I expand the sidebar' : 'collapse it first: When I collapse the sidebar',
  });
});

/**
 * Enter or leave full screen with the page's own toggle (the button of the top bar AdminLTE's full screen plugin
 * answers to), and wait until the browser is (or is no longer) in full screen. The same on both versions.
 *
 * Example #1: When I enter full screen
 * Example #2: When I leave full screen
 * Example #3: When we enter full screen
 * Example #4: When we leave full screen
 * Example #5: And I leave full screen
 */
When(/^(?:I |we )?(enter|leave) full screen$/, async function (action) {
  const want = action === 'enter';
  const s = await h.call(this, 'fullscreenState');
  if (s.on === want) return;
  if (!s.toggle) {
    throw h.failure(this.page, `Could not ${action} full screen: the page has no visible full screen toggle.`, { hint: 'the toggle is a link or a button with data-lte-toggle="fullscreen" (4) or data-widget="fullscreen" (3.2).' });
  }
  await h.clickRef(this, s.toggle, 'the full screen toggle');
  const result = await h.poll(this, (lib, a) => { const t = lib.fullscreenState(); return { done: t.on === a.want, state: t }; }, { want }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the page to be ${want ? '' : 'no longer '}in full screen after its toggle was clicked, but it is ${result.state.on ? '' : 'not '}in full screen.`, {
    hint: 'a browser enters full screen only on a click of the page (a user gesture), and only where full screen is allowed (not in a frame without allowfullscreen).',
  });
});

/**
 * The page is in full screen (with "not": it is not), waiting for the browser to get there.
 *
 * Example #1: Then the page should be in full screen
 * Example #2: Then the page should not be in full screen
 * Example #3: And the page should be in full screen
 * Example #4: And the page should not be in full screen
 * Example #5: But the page should not be in full screen
 */
Then(/^the page should( not)? be in full screen$/, async function (not) {
  const result = await h.poll(this, (lib, a) => { const t = lib.fullscreenState(); return { done: t.on === !a.not, state: t }; }, { not: !!not }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the page ${not ? 'not ' : ''}to be in full screen, but it is ${result.state.on ? '' : 'not '}in full screen.`, {
    hint: not ? 'leave it first: When I leave full screen' : 'enter it first: When I enter full screen',
  });
});

/**
 * AdminLTE 4 only (3.2 has no color mode switcher, and the step fails there with a hint, never passes quietly).
 * Switch the color mode with the page's own switcher: the button whose label (or value) is the mode, "Light", "Dark"
 * or "Auto", opened from its drop-down menu first when it is hidden there; then wait until the mode is applied (its
 * button pressed, and for light or dark, the page drawn in it: data-bs-theme on the page) and the page's colours
 * have finished moving to it (they change with a transition).
 *
 * Example #1: When I switch the dashboard's color mode to "Dark"
 * Example #2: When I switch the dashboard's color mode to "Light"
 * Example #3: When I switch the dashboard's color mode to "Auto"
 * Example #4: When we switch the dashboard's color mode to "dark"
 * Example #5: And I switch the dashboard's color mode to "Light"
 */
When(/^(?:I |we )?switch the dashboard's color mode to "([^"]*)"$/, async function (mode) {
  const buttons = await h.call(this, 'colorButtons');
  if (!buttons.length) {
    throw h.failure(this.page, `Could not switch the dashboard's color mode to "${mode}": the page has no color mode switcher.`, {
      hint: 'the switcher is AdminLTE 4\'s (buttons with data-bs-theme-value, since 4.1); AdminLTE 3.2 has none, so leave this step out of a 3.2 site\'s scenarios (tag them, as the demo\'s @lte4).',
    });
  }
  const hit = await h.call(this, 'pick', buttons, mode);
  if (!hit) {
    throw h.failure(this.page, `Could not switch the dashboard's color mode to "${mode}": the switcher has no such mode.`, { found: `its modes: ${h.listed(buttons.map((b) => b.names[0]))}`, hint: 'a mode is named by the label of its button (or its data-bs-theme-value).' });
  }
  const visible = await h.locatorOf(this, hit.ref).isVisible();
  if (!visible) {
    const toggle = await h.call(this, 'dropdownToggleOf', hit.ref);
    if (toggle) await h.clickRef(this, toggle, 'the color mode menu');
  }
  await h.clickRef(this, hit.ref, `the color mode "${mode}"`);
  const result = await h.poll(this, (lib, a) => {
    const s = lib.colorState();
    const b = s.buttons.find((x) => x.value === a.value);
    const applied = a.value === 'auto' ? true : s.theme === a.value;
    return { done: !!b && b.pressed && applied && s.settled, state: s };
  }, { value: hit.value }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the color mode "${mode}" to be applied after its button was clicked, but the page is drawn in "${result.state.theme || 'its default'}".`, {
    found: `the modes: ${result.state.buttons.map((b) => `${b.name}${b.pressed ? ' (chosen)' : ''}`).join(', ')}`,
    hint: 'AdminLTE 4\'s color mode module applies the mode as data-bs-theme on <html>; a page that opted out (data-lte-color-mode="off") handles it itself.',
  });
});

/**
 * AdminLTE 4 only (3.2 has no color modes: the step fails there with a hint). The page is drawn in a color mode,
 * "light" or "dark" (data-bs-theme on the page, as AdminLTE 4's color mode module resolves it, "auto" included).
 *
 * Example #1: Then the dashboard's color mode should be "dark"
 * Example #2: Then the dashboard's color mode should be "light"
 * Example #3: And the dashboard's color mode should be "dark"
 * Example #4: Then the dashboard's color mode should be "Dark"
 * Example #5: But the dashboard's color mode should be "light"
 */
Then(/^the dashboard's color mode should be "([^"]*)"$/, async function (mode) {
  const want = h.norm(mode).toLowerCase();
  const result = await h.poll(this, (lib, a) => { const s = lib.colorState(); return { done: s.theme === a.want && s.settled, state: s, buttons: s.buttons.length }; }, { want }, h.budget(this));
  if (result.done) return;
  const s = result.state || {};
  throw h.failure(this.page, `Expected the dashboard's color mode to be "${want}", but the page is drawn in "${s.theme || 'no mode (no data-bs-theme on the page)'}".`, {
    hint: result.buttons ? `switch it first: When I switch the dashboard's color mode to "${mode}"` : 'the page has no color mode switcher: color modes are AdminLTE 4\'s (3.2 has none), so leave this step out of a 3.2 site\'s scenarios.',
  });
});

// The banner AdminLTE's build puts at the top of its style sheet: `/*! *   AdminLTE v4.10.4 ...`.
const BANNER = /\/\*![\s*]*AdminLTE\s+v(\d+\.\d+\.\d+[\w.-]*)/i;

/**
 * The page loads AdminLTE's style sheet, read from the address of each `<link rel="stylesheet">` the page has (the
 * file the browser loads): the one whose banner names AdminLTE. With a version ("4", "4.10" or "4.10.4"), the
 * banner's version starts with it. Fails with a hint when the page loads a style sheet that looks like AdminLTE's
 * (its address says "adminlte") but whose banner a build stripped, since the version cannot be read then.
 *
 * Example #1: Then the page should use the dashboard theme
 * Example #2: Then the page should use the dashboard theme at version "4"
 * Example #3: Then the page should use the dashboard theme at version "4.10.4"
 * Example #4: Then the page should use the dashboard theme at version "3.2"
 * Example #5: And the page should use the dashboard theme at version "3.2.0"
 */
Then(/^the page should use the dashboard theme(?: at version "([^"]*)")?$/, async function (version) {
  const hrefs = await h.call(this, 'styleSheets');
  const read = [];
  for (const href of hrefs) {
    let head = '';
    let status = 0;
    try {
      const response = await this.page.request.get(href, { timeout: h.budget(this) });
      status = response.status();
      head = status < 400 ? (await response.text()).slice(0, 2000) : '';
    } catch (e) {
      status = -1;
    }
    const m = head.match(BANNER);
    read.push({ href, status, version: m ? m[1] : '', looksLike: /admin-?lte/i.test(href) });
  }
  const found = `the style sheets of the page: ${read.map((r) => `${r.href} (${r.version ? `AdminLTE v${r.version}` : r.status > 0 && r.status < 400 ? 'no AdminLTE banner' : `not loaded: ${r.status === -1 ? 'no answer' : `HTTP ${r.status}`}`})`).join('; ') || '(none)'}`;
  const lte = read.filter((r) => r.version);
  if (!lte.length) {
    const stripped = read.find((r) => r.looksLike && r.status > 0 && r.status < 400);
    throw h.failure(this.page, stripped
      ? `Expected the page to use AdminLTE's style sheet${version ? ` at version "${version}"` : ''}, but the banner of ${stripped.href} was stripped, so its version cannot be read.`
      : `Expected the page to use AdminLTE's style sheet${version ? ` at version "${version}"` : ''}, but none of its style sheets carries AdminLTE's banner.`, {
      found,
      hint: stripped
        ? 'AdminLTE\'s own build begins its style sheet with "/*! AdminLTE v<version> ..."; a build that strips comments (or bundles AdminLTE into another file) loses it: keep the /*! comments in the build.'
        : 'a page loads AdminLTE with <link rel="stylesheet" href=".../adminlte.min.css">.',
    });
  }
  if (!version) return;
  const want = String(version).replace(/^v/i, '');
  if (lte.some((r) => r.version === want || r.version.startsWith(`${want}.`))) return;
  throw h.failure(this.page, `Expected the page to use AdminLTE's style sheet at version "${version}", but it uses ${h.listed(lte.map((r) => r.version))}.`, {
    found,
    hint: 'the version is the one in the banner of the style sheet the page loads; "4.10" matches 4.10.4.',
  });
});
