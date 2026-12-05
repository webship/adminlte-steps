'use strict';

// The tree menu of a dashboard's sidebar: items with a submenu that slides open and shut (AdminLTE's treeview), and
// the item of the current page, active. AdminLTE 4 slides the submenu in its inline style and sets aria-expanded on
// the item's link; 3.2 slides it with jQuery and sets no ARIA. The steps wait for what a person sees on both (the
// submenu shown or hidden, at rest) and check aria-expanded where the page sets it.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./adminlte-helpers');

const HINT = 'a menu item is an item of the sidebar\'s tree menu (data-lte-toggle="treeview" on 4, data-widget="treeview" on 3.2), named by its label.';

async function item(world, name) {
  return h.resolve(world, 'menuItems', name, 'sidebar menu item', HINT);
}

function describe(s) {
  return `${s.subShown ? 'its submenu is shown' : 'its submenu is hidden'} (classes "${s.classes}"${s.aria ? `, aria-expanded "${s.aria}"` : ''})`;
}

async function toState(world, ref, want) {
  return h.poll(world, (lib, a) => { const s = lib.menuItemState(a.ref); return { done: s.hasSub && s.subShown === a.want && s.open === a.want && s.ariaAgrees && !s.moving, state: s }; }, { ref, want }, h.budget(world));
}

/**
 * Expand or collapse an item of the sidebar's tree menu, named by its label, with a click on it, and wait until its
 * submenu has slid open (shown, the item marked open) or shut (hidden), and stopped. The same on both versions; on
 * AdminLTE 4 the item's link also says aria-expanded "true" or "false", and the step waits for it. An item already in
 * that state is left as it is; an item without a submenu fails, saying so.
 *
 * Example #1: When I expand the "Reports" sidebar menu item
 * Example #2: When I collapse the "Reports" sidebar menu item
 * Example #3: When I expand the "Settings" sidebar menu item
 * Example #4: When we collapse the "Settings" sidebar menu item
 * Example #5: When I expand the "reports" sidebar menu item
 */
When(/^(?:I |we )?(expand|collapse) the "([^"]*)" sidebar menu item$/, async function (action, name) {
  const want = action === 'expand';
  const ref = await item(this, name);
  const first = await h.poll(this, (lib, a) => { const s = lib.menuItemState(a.ref); return { done: !s.moving, state: s }; }, { ref }, h.budget(this));
  const s = first.state || {};
  if (!s.hasSub) {
    throw h.failure(this.page, `Could not ${action} the "${name}" sidebar menu item: it has no submenu.`, { hint: 'only an item with a nested <ul class="nav-treeview"> opens and closes; an item without one is a link (check it with: Then the "..." sidebar menu item should be active).' });
  }
  if (s.subShown === want && s.open === want) return;
  if (!s.drawn) {
    throw h.failure(this.page, `Could not ${action} the "${name}" sidebar menu item: it is not shown (the sidebar is collapsed?).`, { hint: 'expand the sidebar first: When I expand the sidebar' });
  }
  await h.clickRef(this, s.link, `the "${name}" sidebar menu item`);
  const result = await toState(this, ref, want);
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" sidebar menu item to be ${want ? 'expanded' : 'collapsed'} after it was clicked, but ${describe(result.state || {})}.`, {
    hint: (result.state || {}).subShown === want ? 'the submenu moved but the item\'s aria-expanded did not follow.' : 'check that the page loads AdminLTE\'s script and that the menu carries data-lte-toggle="treeview" (4) or data-widget="treeview" (3.2).',
  });
});

/**
 * An item of the sidebar's tree menu is expanded (its submenu shown) or collapsed (its submenu hidden), at rest. The
 * same on both versions; on AdminLTE 4, whose links carry aria-expanded, it must agree with what is drawn (3.2 sets no
 * ARIA there, and only what is drawn decides).
 *
 * Example #1: Then the "Reports" sidebar menu item should be expanded
 * Example #2: Then the "Reports" sidebar menu item should be collapsed
 * Example #3: Then the "Settings" sidebar menu item should be collapsed
 * Example #4: And the "Settings" sidebar menu item should be expanded
 * Example #5: But the "Reports" sidebar menu item should be collapsed
 */
Then(/^the "([^"]*)" sidebar menu item should be (expanded|collapsed)$/, async function (name, wanted) {
  const ref = await item(this, name);
  const result = await toState(this, ref, wanted === 'expanded');
  if (result.done) return;
  const s = result.state || {};
  if (!s.hasSub) throw h.failure(this.page, `Expected the "${name}" sidebar menu item to be ${wanted}, but it has no submenu.`, { hint: 'only an item with a nested <ul class="nav-treeview"> opens and closes.' });
  throw h.failure(this.page, `Expected the "${name}" sidebar menu item to be ${wanted}, but ${describe(s)}.`, {
    hint: !s.ariaAgrees ? 'the item\'s aria-expanded disagrees with what is drawn.' : `${wanted === 'expanded' ? 'expand' : 'collapse'} it first: When I ${wanted === 'expanded' ? 'expand' : 'collapse'} the "${name}" sidebar menu item`,
  });
});

/**
 * An item of the sidebar's tree menu is active (its link has the class active: the page it leads to, or the item
 * whose submenu holds it), or with "not" is not. The same on both versions.
 *
 * Example #1: Then the "Cards" sidebar menu item should be active
 * Example #2: Then the "Dashboard" sidebar menu item should not be active
 * Example #3: Then the "Reports" sidebar menu item should be active
 * Example #4: And the "Dashboard" sidebar menu item should be active
 * Example #5: But the "Components" sidebar menu item should not be active
 */
Then(/^the "([^"]*)" sidebar menu item should( not)? be active$/, async function (name, not) {
  const ref = await item(this, name);
  const result = await h.poll(this, (lib, a) => { const s = lib.menuItemState(a.ref); return { done: s.active === !a.not, state: s }; }, { ref, not: !!not }, h.budget(this));
  if (result.done) return;
  const active = await h.poll(this, (lib) => ({ done: true, names: lib.menuItems().filter((i) => lib.menuItemState(i.ref).active).map((i) => i.names[0]) }), null, 100);
  throw h.failure(this.page, `Expected the "${name}" sidebar menu item ${not ? 'not ' : ''}to be active, but it is ${result.state.active ? '' : 'not '}active.`, {
    found: `the active menu items: ${h.listed(active.names)}`,
    hint: 'the page marks its own item active with the class active on the item\'s link (and the item whose submenu holds it).',
  });
});
