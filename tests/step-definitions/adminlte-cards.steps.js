'use strict';

// The cards of a dashboard and their tools (AdminLTE's card widget: collapse, maximize, remove), and a chat's
// contacts pane (its direct chat). AdminLTE's script slides a card's body shut and open, fills the window with a
// maximized card, and fades a removed card away: AdminLTE 4 takes it off the page, 3.2 hides it. The steps wait for
// what a person sees on both, at rest.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./adminlte-helpers');

const CARD_HINT = 'a card is a Bootstrap .card, named by the text of its .card-title.';
const TOOL_OF = { collapse: 'collapse', expand: 'collapse', maximize: 'maximize', restore: 'maximize', remove: 'remove' };

async function card(world, name) {
  return h.resolve(world, 'cards', name, 'card', CARD_HINT);
}

function describe(s) {
  if (!s || s.gone) return 'it is gone from the page';
  if (!s.shown) return `it is not shown (classes "${s.classes}")`;
  return `it is ${s.collapsed ? 'collapsed' : 'expanded'}${s.maximized ? ' and maximized' : ''} (classes "${s.classes}")`;
}

const STATES = {
  collapse: (s) => s.shown && s.collapsed && !s.bodyShown,
  expand: (s) => s.shown && !s.collapsed && s.bodyShown,
  maximize: (s) => s.shown && s.maximized,
  restore: (s) => s.shown && !s.maximized,
  remove: (s) => !s.shown,
};

/**
 * Collapse, expand, maximize, restore or remove a card, named by its title, with its own tool in its header (the
 * collapse, maximize or remove button AdminLTE's card widget answers to), and wait until the card has got there and
 * stopped moving. What a person sees is the same on both versions: collapsed, only the card's header is shown;
 * expanded, its body too; maximized, the card fills the window; restored, it is back in its place; removed, it is
 * gone from view (AdminLTE 4 takes it off the page, 3.2 hides it). A card already in that state is left as it is; a
 * card without that tool fails, saying so.
 *
 * Example #1: When I collapse the "Sales" card
 * Example #2: When I expand the "Visitors" card
 * Example #3: When I maximize the "Sales" card
 * Example #4: When I restore the "Sales" card
 * Example #5: When we remove the "Rainfall" card
 */
When(/^(?:I |we )?(collapse|expand|maximize|restore|remove) the "([^"]*)" card$/, async function (action, name) {
  const ref = await card(this, name);
  const first = await h.poll(this, (lib, a) => { const s = lib.cardState(a.ref); return { done: s.gone || !s.moving, state: s }; }, { ref }, h.budget(this));
  const s = first.state || {};
  if (s.gone || !s.shown) {
    if (action === 'remove') return;
    throw h.failure(this.page, `Could not ${action} the "${name}" card: ${describe(s)}.`, { hint: 'a removed card cannot come back without a reload of the page.' });
  }
  const done = (await h.call(this, 'cardState', ref));
  if (STATES[action](done)) return;
  const tool = await h.call(this, 'cardTool', ref, TOOL_OF[action]);
  if (!tool) {
    throw h.failure(this.page, `Could not ${action} the "${name}" card: it has no ${TOOL_OF[action]} tool.`, {
      found: `its tools: ${h.listed(s.tools)}`,
      hint: 'a card\'s tools are buttons in its .card-tools with data-lte-toggle="card-collapse|card-maximize|card-remove" (4) or data-card-widget="collapse|maximize|remove" (3.2).',
    });
  }
  await h.clickRef(this, tool, `the ${TOOL_OF[action]} tool of the "${name}" card`);
  const result = await h.poll(this, (lib, a) => {
    const t = lib.cardState(a.ref);
    const ok = { collapse: t.shown && t.collapsed && !t.bodyShown, expand: t.shown && !t.collapsed && t.bodyShown, maximize: t.shown && t.maximized, restore: t.shown && !t.maximized, remove: !t.shown }[a.action];
    return { done: ok && (t.gone || !t.moving), state: t };
  }, { ref, action }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" card to be ${{ collapse: 'collapsed', expand: 'expanded', maximize: 'maximized', restore: 'restored', remove: 'gone from view' }[action]} after its ${TOOL_OF[action]} tool was clicked, but ${describe(result.state)}.`, {
    hint: 'check that the page loads AdminLTE\'s script; a page may cancel a removal (remove.lte.card-widget) to ask first.',
  });
});

/**
 * A card, named by its title, is collapsed (only its header shown), expanded (its body shown) or maximized (filling
 * the window), at rest. The same on both versions.
 *
 * Example #1: Then the "Sales" card should be collapsed
 * Example #2: Then the "Sales" card should be expanded
 * Example #3: Then the "Sales" card should be maximized
 * Example #4: And the "Visitors" card should be collapsed
 * Example #5: But the "Wind" card should be expanded
 */
Then(/^the "([^"]*)" card should be (collapsed|expanded|maximized)$/, async function (name, wanted) {
  const ref = await card(this, name);
  const action = { collapsed: 'collapse', expanded: 'expand', maximized: 'maximize' }[wanted];
  const result = await h.poll(this, (lib, a) => {
    const t = lib.cardState(a.ref);
    const ok = { collapse: t.shown && t.collapsed && !t.bodyShown, expand: t.shown && !t.collapsed && t.bodyShown, maximize: t.shown && t.maximized }[a.action];
    return { done: ok && !t.moving, state: t };
  }, { ref, action }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" card to be ${wanted}, but ${describe(result.state)}.`, {
    hint: `${action} it first: When I ${action} the "${name}" card`,
  });
});

/**
 * A card, named by its title, is shown, or with "not" is gone from view: taken off the page (AdminLTE 4's removal)
 * or hidden (3.2's), at rest. A card that is not on the page at all is "not shown" too.
 *
 * Example #1: Then the "Rainfall" card should be shown
 * Example #2: Then the "Rainfall" card should not be shown
 * Example #3: Then the "Sales" card should be shown
 * Example #4: And the "Wind" card should not be shown
 * Example #5: But the "Notes" card should be shown
 */
Then(/^the "([^"]*)" card should( not)? be shown$/, async function (name, not) {
  if (!not) {
    const result = await h.poll(this, (lib, a) => {
      const items = lib.cards();
      const hit = lib.pick(items, a.name);
      if (!hit) return { done: false, missing: true, names: items.map((i) => i.names[0]) };
      const t = lib.cardState(hit.ref);
      return { done: t.shown && !t.moving, state: t };
    }, { name }, h.budget(this));
    if (result.done) return;
    if (result.missing) {
      throw h.failure(this.page, `Expected the "${name}" card to be shown, but it is not on the page.`, {
        found: `the cards on the page: ${h.listed(result.names)}`,
        hint: `a removed card is taken off the page (AdminLTE 4) or hidden (3.2); ${CARD_HINT}`,
      });
    }
    throw h.failure(this.page, `Expected the "${name}" card to be shown, but ${describe(result.state)}.`, { hint: CARD_HINT });
  }
  const result = await h.poll(this, (lib, a) => {
    const hit = lib.pick(lib.cards(), a.name);
    if (!hit) return { done: true };
    const t = lib.cardState(hit.ref);
    return { done: !t.shown, state: t };
  }, { name }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" card not to be shown, but ${describe(result.state)}.`, {
    hint: `remove it first: When I remove the "${name}" card`,
  });
});

/**
 * A card, named by its title, shows a text (a part of its visible text, compared without regard to letter case,
 * white space and the kind of quote marks), or with "not" does not: a collapsed card shows only its header.
 *
 * Example #1: Then the "Sales" card should show "1,284 orders"
 * Example #2: Then the "Sales" card should not show "1,284 orders"
 * Example #3: Then the "Rainfall" card should show "31 mm"
 * Example #4: And the "Visitors" card should not show "9,310"
 * Example #5: Then the "Team chat" card should show "The tide gauge is back online."
 */
Then(/^the "([^"]*)" card should( not)? show "([^"]*)"$/, async function (name, not, wanted) {
  const ref = await card(this, name);
  const result = await h.poll(this, (lib, a) => {
    const t = lib.cardState(a.ref);
    const has = t.shown && lib.lower(t.text || '').includes(lib.lower(a.wanted));
    return { done: (a.not ? !has : has) && !t.moving, state: t };
  }, { ref, wanted, not: !!not }, h.budget(this));
  if (result.done) return;
  const s = result.state || {};
  throw h.failure(this.page, `Expected the "${name}" card ${not ? 'not ' : ''}to show "${wanted}", but ${not ? 'it does' : (s.shown ? 'it does not' : describe(s))}.`, {
    found: s.shown ? `it reads "${h.excerpt(s.text, 140)}"` : undefined,
    hint: not ? `collapse it first: When I collapse the "${name}" card` : 'a collapsed card shows only its header: expand it first.',
  });
});

const CHAT_HINT = 'a chat is AdminLTE\'s direct chat (a .card with the class direct-chat), named by its card\'s title.';

/**
 * Open or close the contacts of a chat (AdminLTE's direct chat), named by its card's title, with its contacts button
 * (data-lte-toggle="chat-pane" on 4, data-widget="chat-pane-toggle" on 3.2), and wait until the contacts pane has
 * slid over the messages (or away) and stopped. The same on both versions.
 *
 * Example #1: When I open the contacts of the "Team chat" chat
 * Example #2: When I close the contacts of the "Team chat" chat
 * Example #3: When we open the contacts of the "Team chat" chat
 * Example #4: When we close the contacts of the "Team chat" chat
 * Example #5: When I open the contacts of the "team chat" chat
 */
When(/^(?:I |we )?(open|close) the contacts of the "([^"]*)" chat$/, async function (action, name) {
  const want = action === 'open';
  const ref = await h.resolve(this, 'chats', name, 'chat', CHAT_HINT);
  const s = await h.call(this, 'chatState', ref);
  if (s.open === want && s.paneVisible === want) return;
  if (!s.toggle) {
    throw h.failure(this.page, `Could not ${action} the contacts of the "${name}" chat: it has no contacts button.`, { hint: 'the button has data-lte-toggle="chat-pane" (4) or data-widget="chat-pane-toggle" (3.2).' });
  }
  await h.clickRef(this, s.toggle, `the contacts button of the "${name}" chat`);
  const result = await h.poll(this, (lib, a) => { const t = lib.chatState(a.ref); return { done: t.open === a.want && t.paneVisible === a.want && !t.moving, state: t }; }, { ref, want }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the contacts of the "${name}" chat to be ${want ? 'shown' : 'hidden'} after its contacts button was clicked, but they are ${result.state.paneVisible ? 'shown' : 'hidden'} (classes "${result.state.classes}").`, {
    hint: 'check that the page loads AdminLTE\'s script.',
  });
});

/**
 * The contacts of a chat (AdminLTE's direct chat), named by its card's title, are shown (the pane over the messages)
 * or hidden, at rest. The same on both versions.
 *
 * Example #1: Then the contacts of the "Team chat" chat should be shown
 * Example #2: Then the contacts of the "Team chat" chat should be hidden
 * Example #3: And the contacts of the "Team chat" chat should be shown
 * Example #4: But the contacts of the "Team chat" chat should be hidden
 * Example #5: Then the contacts of the "team chat" chat should be hidden
 */
Then(/^the contacts of the "([^"]*)" chat should be (shown|hidden)$/, async function (name, wanted) {
  const ref = await h.resolve(this, 'chats', name, 'chat', CHAT_HINT);
  const want = wanted === 'shown';
  const result = await h.poll(this, (lib, a) => { const t = lib.chatState(a.ref); return { done: t.open === a.want && t.paneVisible === a.want && !t.moving, state: t }; }, { ref, want }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the contacts of the "${name}" chat to be ${wanted}, but they are ${result.state.paneVisible ? 'shown' : 'hidden'} (classes "${result.state.classes}").`, {
    hint: `${want ? 'open' : 'close'} them first: When I ${want ? 'open' : 'close'} the contacts of the "${name}" chat`,
  });
});
