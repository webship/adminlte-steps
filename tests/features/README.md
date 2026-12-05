# Features

Reference features for the demo site of this repository (`demo-site/`, a made-up dashboard with the markup of
AdminLTE's documentation: the sidebar and its tree menu, cards with tools, a chat, and the Bootstrap components inside
it). Copy a feature into your project and replace the pages, names and texts with those of your dashboard: a menu
item's label, a card's title, a chat's title.

| Feature | Covers |
| --- | --- |
| `sidebar` | The sidebar collapsed and expanded with its toggle; on a narrow screen it starts collapsed, opens over the page and closes with a click beside it. |
| `menu` | The tree menu: an item opens and closes its submenu (several open at once), the item of the current page and the item whose submenu holds it are active. |
| `cards` | A card's tools: collapse and expand, a card that starts collapsed, maximize and restore, remove (gone from view). |
| `chat` | A chat's contacts pane, opened and closed. |
| `page` | Full screen and back, the color mode (`@lte4`), the theme's style sheet of each version, an accessibility audit (`@lte4`). |
| `bootstrap-inside` | The Bootstrap components inside the dashboard (a dialog, tabs, a drop-down menu of the top bar, an alert), driven by the Bootstrap pack's own steps on both versions. |

`@lte4` marks a scenario that holds on AdminLTE 4 only, `@lte3` one for the 3.2 pages only; the default run of
`cucumber.js` leaves out `@lte3`, the 3.2 lane (`npm run test:v3`) leaves out `@lte4`. A run leaves the site as it
found it: the demo site is static, and every change a scenario makes lives in its own browser (the color mode, which
AdminLTE 4 keeps in the browser's storage, lives in the scenario's own browser context).
