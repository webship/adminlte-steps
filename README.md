<p align="center"><img src="https://raw.githubusercontent.com/webship/adminlte-steps/2.0.x/assets/logo.png" alt="AdminLTE logo" width="96"></p>

# adminlte-steps

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/adminlte-steps) · [GitHub](https://github.com/webship/adminlte-steps) · [Issues](https://github.com/webship/adminlte-steps/issues) · [Releases](https://github.com/webship/adminlte-steps/releases) · [Docs](https://webship.co/docs/webship-js/2.0.x/adminlte-step-definitions) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for the components AdminLTE adds to Bootstrap, for
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser
automation harness built on Playwright and Cucumber-js.

`@webship-js/adminlte-steps` works on any dashboard built on AdminLTE 4,
whatever its back end, and on 3.2 wherever the same step holds: the sidebar
and its toggle, the tree menu of the sidebar, a card's tools (collapse,
maximize, remove), a chat's contacts pane, full screen, and (on 4) the color
mode. The Bootstrap components inside a dashboard (dialogs, drop-down menus,
tabs, alerts, form states ...) are Bootstrap's own, and the
[Bootstrap pack](https://github.com/webship/bootstrap-steps)
(`@webship-js/bootstrap-steps`) drives them: **load both packs together**. This
pack shares no phrase with it.

AdminLTE's script moves its components: the sidebar slides, a submenu slides
open, a card's body slides shut, a removed card fades away. Every step waits
for the end state a person sees (the sidebar out of the window, the submenu
shown, the card gone from view) and for the movement to be over: no CSS
transition or animation running in the component, no jQuery animation
(AdminLTE 3.2 slides with jQuery), no slide still written in its inline
style, its box the same at two looks in a row. No step sleeps for a fixed
time.

No step phrase names the framework: a scenario reads `When I collapse the
sidebar`, `When I expand the "Reports" sidebar menu item` and `When I remove
the "Sales" card`.

CI serves the pack's demo site (`demo-site/`, a made-up dashboard with
AdminLTE's documented markup) with DDEV on the runner and runs the whole
suite, with the Bootstrap pack beside this one, against its AdminLTE 4 pages
twice, then the assertions that must fail, then the same against its 3.2
pages; see [`.github/workflows/test.yml`](.github/workflows/test.yml).

## The versions

The latest AdminLTE is 4.10.4. The pack runs on it, and on 3.2.0 too: 3.2
(February 2022, on Bootstrap 4.6 and jQuery) was the only stable line for four
years, until 4.0.0 came out in May 2026, so most dashboards and the
integrations built on AdminLTE (for Laravel, Django, Rails and the rest) still
run it. The demo serves both: 4.10.4 at its root, 3.2.0 under `/3.2/`. The two
differ in what their script leaves on the page, and each step says what a
person sees on both:

| | AdminLTE 4 | AdminLTE 3.2 |
| --- | --- | --- |
| A collapsed sidebar | out of the window | a strip of icons on a wide screen, out of the window on a narrow one |
| A submenu's ARIA | `aria-expanded` on the item's link, checked by the steps | none: what is drawn decides |
| A removed card | taken off the page | hidden |
| Events | `collapsed.lte.card-widget`, `expanded.lte.treeview` ... | jQuery's only |
| Color mode | a switcher (`data-bs-theme-value`) | none |

The two color mode steps are AdminLTE 4's: on a page without a switcher (3.2)
they fail with a hint, never pass quietly, and the demo's scenarios that use
them are tagged `@lte4`, which the 3.2 lane leaves out.

## From nothing to a green run

What the machine needs: git, Node.js 24 or later with npm, and Docker with
[DDEV](https://ddev.com) for the demo site (or no container at all: `npx
http-server` serves the same pages).

**1. A site.** Any dashboard built on AdminLTE works (step 5 points the suite
at it). To start, use the demo site of this repository: static pages with
AdminLTE 4.10.4 (and the same pages on 3.2.0 under `/3.2/`). Start it with
DDEV:

```bash
git clone https://github.com/webship/adminlte-steps.git
cd adminlte-steps/demo-site
ddev start
```

The site answers at `http://adminlte-steps-demo.ddev.site`. Without DDEV, from
the `adminlte-steps` folder, `npx --yes http-server@14.1.1 demo-site -p 8080
-s` serves it at `http://127.0.0.1:8080`; leave it running in its own terminal.

In the [Webship Workspace](https://github.com/webship/workspace), its AdminLTE
plugin serves the same demo site in a container instead, in a sites folder of
the workspace (`dev/` here; `test/`, `sandboxes/` and `demos/` work the same),
on DDEV or with `--runtime docker`, `podman` or `kubernetes`:

```bash
bash core/scripts/plugins.sh --require adminlte --with-needs
bash core/scripts/plugins.sh --activate adminlte --with-needs
bash core/scripts/plugins.sh --install adminlte
bash dev/cmd-adminlte-project.sh ltesite --install
```

That site answers at `https://ltesite.ddev.site` (`--adminlte 3.2` serves the
3.2 pages there instead). Neither site has accounts: the steps need none.

**2. A test project**, in another folder:

```bash
mkdir adminlte-tests && cd adminlte-tests
npm init -y
npm install --save-dev webship-js @webship-js/bootstrap-steps @webship-js/adminlte-steps
npx init-webship-js
```

**3. `cucumber.js`.** Replace the file with the wiring of the two packs, the
tags that keep the lanes of this repository out of a normal run, and the
address of the site:

```javascript
module.exports = {
  default: {
    requireModule: ['tsx/cjs'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',
      'node_modules/@webship-js/bootstrap-steps/tests/step-definitions/*.js',
      'node_modules/@webship-js/adminlte-steps/tests/step-definitions/*.js',
      'tests/step-definitions/**/*.js',
    ],
    paths: ['tests/features/**/*.feature'],
    // Work in progress, the assertions that must fail, and the scenarios of the 3.2 pages only
    // stay out of a normal run (for the 3.2 pages: 'not @wip and not @must-fail and not @lte4').
    tags: 'not @wip and not @must-fail and not @lte3',
    format: ['@cucumber/pretty-formatter', 'json:tests/reports/cucumber_report.json'],
    worldParameters: {
      launchUrl: process.env.LAUNCH_URL || 'http://adminlte-steps-demo.ddev.site',
      javascript: { mode: 'warn', levels: ['error'] },
      minWaitTime: { page: 3000, before_scenario: 0, after_scenario: 0, before_step: 0, after_step: 0 },
    },
  },
};
```

**4. A first feature**, `tests/features/first-run.feature`:

```gherkin
Feature: First run
  Scenario: The sidebar's menu and a card
    Given I am on "/index.html"
    When I expand the "Reports" sidebar menu item
    Then the "Reports" sidebar menu item should be expanded
    When I collapse the "Sales" card
    Then the "Sales" card should be collapsed

  Scenario: A dialog inside the dashboard (the Bootstrap pack)
    Given I am on "/components.html"
    When I open the "Export report" dialog
    Then the "Export report" dialog should show "exported as a spreadsheet"
```

**5. Run it.** Set `LAUNCH_URL` to the address of the site:

```bash
LAUNCH_URL=http://adminlte-steps-demo.ddev.site npm test
```

From there, copy the features of [`tests/features/`](tests/features/) (they
also ship in the package): together they use every step of the pack.

### On a site of your own

The steps read AdminLTE's standard markup, so the features of your dashboard
name its own parts: the labels of its sidebar menu, the titles of its cards.
Point `LAUNCH_URL` at it and write them from what its pages show. `Then the
page should use the dashboard theme at version "4"` says which AdminLTE the
page loads.

In the Webship Workspace, any project with a testing setup takes the two packs
beside its platform's own:

```bash
bash dev/cmd-tools-testing.sh mysite --add-steps bootstrap
bash dev/cmd-tools-testing.sh mysite --add-steps adminlte
```

### What the suite tests

The features of this repository run every step of the pack against the demo
site, in CI on every change: the sidebar collapsed and expanded with its
toggle, and on a narrow screen opened over the page and closed with a click
beside it; the tree menu (an item opened and closed, two open at once, the
active item and its parent); a card's tools (collapse and expand, a card that
starts collapsed, maximize and restore, remove); a chat's contacts; full
screen; the color mode (4); the theme's style sheet of each version; an
accessibility audit (4); and the Bootstrap components inside the dashboard
with the Bootstrap pack's steps. The 3.2 lane runs the same features against
the 3.2 pages, but for the color mode and the audit.

Not tested: the sidebar search, the control sidebar, the iframe mode and the
todo list of 3.2, and the charts and plugins a dashboard adds.

## Requirements

- Node.js 24 or later
- A webship-js 2.0 test project (webship-js 2.0.20 or later)
- `@webship-js/bootstrap-steps` 2.0 beside it, for the Bootstrap components
- A dashboard built on AdminLTE 4 (or 3.2), with its script

## Install

```bash
npm install --save-dev @webship-js/bootstrap-steps @webship-js/adminlte-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the [`@webship.co/workspace-adminlte`](https://webship.co/docs/webship-workspace/1.0.x/plugins/adminlte) plugin builds a site and wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-adminlte#install).

## Users and roles

None: the sites this covers have no sign-in, so no account is needed.

## Test users

None. The demo site is static and has no sign-in; the steps need no account on
any site (log in with your platform's own step pack when a page needs it).
`cucumber.js` lists no accounts and no scenario signs in:

```json
{}
```

## What is included

| File | Steps | Covers |
| --- | --- | --- |
| `adminlte-layout.steps.js` | 7 | The sidebar (collapse, expand, its state), full screen (enter, leave, its state), the color mode (switch it, its state; AdminLTE 4), and the theme's style sheet at a version. |
| `adminlte-menu.steps.js` | 3 | The tree menu of the sidebar: expand or collapse an item, its state, an active item. |
| `adminlte-cards.steps.js` | 6 | A card's tools (collapse, expand, maximize, restore, remove), a card's state, a card shown or gone from view, what a card shows, a chat's contacts (open, close, their state). |
| `adminlte-helpers.js` | | Shared plumbing for the files above and for your own steps: the wait budget, the poll on the page, the page side (finding a component by the name a person reads, reading its state and whether it still moves), clicks, the failure messages. It registers no step. |

## How the steps find things and wait

- **By what a person reads.** A sidebar menu item by its label (without its
  arrow), a card by its `.card-title`, a chat by its card's title. A name
  matches exactly, then without regard to case, then by its start. The hooks
  of the components are AdminLTE's own: `data-lte-toggle="sidebar|treeview|
  card-collapse|card-maximize|card-remove|chat-pane|fullscreen"` on 4,
  `data-widget="pushmenu|treeview|chat-pane-toggle|fullscreen"` and
  `data-card-widget="collapse|maximize|remove"` on 3.2.
- **On what a person sees, at rest.** The sidebar is expanded when it is drawn
  at its full width inside the window; a submenu is open when it is shown and
  its item has `menu-open` (and, on 4, its link `aria-expanded="true"`); a card
  is collapsed when only its header is shown, maximized with
  `maximized-card`, gone when it is off the page or hidden; a chat's contacts
  are shown when their pane lies over the messages. Each step also waits for
  the movement to end (see above).
- **As a person does.** On a narrow screen the open sidebar covers its own
  toggle: `When I collapse the sidebar` clicks beside it, on the overlay, as a
  person would. A color mode hidden in its drop-down menu is reached by
  opening the menu first.
- **No fixed sleeps.** A step waits at most `minWaitTime.page` (at least 10
  seconds). The page is looked at every 50 milliseconds from Node.js, never
  with a timer of the page.
- **Failures say what was found.** `Expected the "Sales" card to be collapsed,
  but it is expanded (classes "card card-primary card-outline").` with a hint
  on where to look.

## Steps

One example of each step; the JSDoc block above each definition holds five.

### `adminlte-layout.steps.js` (7)

- `When I collapse the sidebar`
- `Then the sidebar should be expanded`
- `When I enter full screen`
- `Then the page should not be in full screen`
- `When I switch the dashboard's color mode to "Dark"` (AdminLTE 4)
- `Then the dashboard's color mode should be "dark"` (AdminLTE 4)
- `Then the page should use the dashboard theme at version "4.10"`

### `adminlte-menu.steps.js` (3)

- `When I expand the "Reports" sidebar menu item`
- `Then the "Reports" sidebar menu item should be expanded`
- `Then the "Cards" sidebar menu item should be active`

### `adminlte-cards.steps.js` (6)

- `When I remove the "Rainfall" card`
- `Then the "Sales" card should be collapsed`
- `Then the "Rainfall" card should not be shown`
- `Then the "Sales" card should show "1,284 orders"`
- `When I open the contacts of the "Team chat" chat`
- `Then the contacts of the "Team chat" chat should be shown`

## Phrases and the other packs

None of the 16 phrases matches a step of the Bootstrap pack, or of any other
pack published under `@webship-js` (the check covers the examples and features
of each side). The words "sidebar menu item" and "the dashboard's color mode"
are chosen so: a TYPO3 site's "menu item" and a documentation site's "color
mode" are other packs' phrases.

## Testing this package

```bash
npm install
npm run demo:serve &       # the demo site at http://127.0.0.1:8080 (or: cd demo-site && ddev start)
npm run test:examples      # the examples and the features against the step patterns (with the Bootstrap pack's)
npm run test:paths         # a feature or a scenario named on the command line runs alone
npx cucumber-js --dry-run  # no undefined and no ambiguous step
LAUNCH_URL=http://127.0.0.1:8080 npm test              # the suite, against the 4 pages
LAUNCH_URL=http://127.0.0.1:8080 npm run test:v3       # the suite, against the 3.2 pages
LAUNCH_URL=http://127.0.0.1:8080 npm run test:must-fail   # assertions that must fail, each with its message
LAUNCH_URL=http://127.0.0.1:8080 npm run test:contrast    # the top bar and the cards' tools readable, light and dark
```

`tests/must-fail/` holds scenarios that assert something that is not true on the
demo site; `npm run test:must-fail` checks that each one fails at its last
step, with the message it announces and a hint. Two of them prove that the
color mode steps fail on 3.2 rather than pass; `MUST_FAIL_TAGS="@must-fail and
not @lte4"` runs them against the 3.2 pages. Two pages of the demo exist only
for them: `no-banner.html` (a style sheet named like AdminLTE's whose banner
is gone) and `no-sidebar.html`.

## The demo site

[`demo-site/`](demo-site/) is a made-up "Field Office" dashboard: the layout,
sidebar, tree menu, card tools and direct chat markup of AdminLTE's
documentation for each version, with texts of its own, and a page of Bootstrap
components inside the dashboard. It uses no icon font and loads nothing from
another site: text glyphs with an `aria-label` stand in for the icons. The
demo's tree menu leaves out the `role` the documentation puts on its `<ul>`
(`navigation` on 4, `menu` on 3.2), which makes its items fail the
accessibility audit's list rule; the `<nav>` around it carries the name.

- The demo's own style sheet, `css/demo.css` (one for each version), changes only colours AdminLTE draws below the
  4.5:1 contrast small text needs: the card tools (about 3.1:1 in light mode and 4.1:1 in dark mode on 4; 2.1:1 on
  3.2) and 3.2's light top bar links (about 4.0:1). `npm run test:contrast` (`tests/check-contrast.js`) checks that
  the top bar's links and the cards' tools stay at 4.5:1 or more, in light and dark mode on 4, measuring the colour a
  person sees: the axe audit leaves those glyphs out, since they are `aria-hidden` and named by their `aria-label`.
- AdminLTE is released under the
  [MIT licence](https://github.com/ColorlibHQ/AdminLTE/blob/master/LICENSE),
  copyright Colorlib; its compiled files (4.10.4 in `demo-site/vendor/`, 3.2.0
  in `demo-site/3.2/vendor/`) are in this repository with their `LICENSE`
  beside them.
- Bootstrap 5.3.9 and 4.6.2 are released under the MIT licence, copyright The
  Bootstrap Authors; jQuery 3.6.4 under the MIT licence, copyright the OpenJS
  Foundation and other contributors. Each is beside its licence.

## How the steps were written

Every component a step touches was opened in a real browser first, on both
versions, and its classes, ARIA, events and drawn state were read before,
during and after each action: what AdminLTE's script changes, how long it
moves, what 4 and 3.2 do differently. The steps were written from that, and
are proven on AdminLTE 4.10.4 (Bootstrap 5.3.9) and 3.2.0 (Bootstrap 4.6.2,
jQuery 3.6.4), in English, with Chromium.

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## License

MIT

## Logo

The AdminLTE logo in this README is AdminLTE's own (`dist/assets/img/AdminLTELogo.png` of its 4.10.4 release, unmodified), under AdminLTE's MIT licence (Simple Icons has no AdminLTE icon). AdminLTE and its logo are Colorlib's; it names the theme the pack tests, and this pack is not affiliated with or endorsed by them.
