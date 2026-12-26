# Design

How Panoplie looks, and how to build a new screen that fits in. This file describes the interface as it is. The values live in the code: if this file and `components/base.scss` differ, the code is right and this file must be fixed.

Read [ACCESSIBILITY.md](ACCESSIBILITY.md) as well before changing the interface.

## Principles

- **A calm workbench.** The interface sits next to the page being inspected and must not compete with it: a plain background, white cards, thin borders, light shadows, few colors.
- **The answer first.** A tool opens on its verdict or its counters, then the details. Long explanations stay folded.
- **The value stands out.** On a result card, the name of the field is small and muted, and the value found is the largest text (1rem, 600). With no value, the finding takes its place. In a list, the issue found is in 600.
- **Color has a meaning.** Red, amber and green only say fail, to review and pass. The accent marks what is active, focused or clickable. Nothing is colored for decoration, except the tool tiles, tinted by group.
- **One look for one role.** Reuse a component of `components/` before writing new styles. Those that the image editor also uses, such as `Tooltip` or `Switch`, come from shotbrush-core: a change there also reaches the ShotBrush extension.
- **Narrow by default.** Everything must work in a 320 px wide side panel and in the 400 px popup, in one column.

## Identity

- Name: Panoplie, with the French spelling, in every language.
- Logo: a rounded dark square holding a P in two parts, the stem in paper and the bowl in wood. Its colors never change with the theme: ink `#1F2430`, paper `#F4F1EA`, wood `#B7793F`.
- In the interface, use the `Logo` component, drawn from `utils/logo.ts`, for the icon alone. When the name goes with it, use `FullLogo`, which shows the small files of `brand/logo/` at their own size, because their lines only fall on whole pixels there: never type the name next to the icon. The loader draws the same P, the stem then the bowl. Every other version is in `brand/`.
- Extension icon: `brand/icon/panoplie-icon-small.svg` for 16, 32, 48 and 96 px, drawn on a 16 px grid with no outer margin so that it stays large and sharp in the toolbar. `brand/icon/panoplie-icon.svg` for 128 px, with a margin. The PNG files are in `public/icon/`.

## Colors

Never write a color in a component: use a token. The exceptions are the logo, the loader, the previews of the palette setting and the link cards of the share preview, which copy the colors of each network, in light and in dark.

| Token                                                                       | Role                                                        |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `--color-text`                                                              | Main text, and the background of the primary button         |
| `--color-background`                                                        | Page background, and the text on `--color-text`             |
| `--color-surface`                                                           | Cards, fields and secondary buttons                         |
| `--color-hover`                                                             | Hovered rows and buttons, neutral chips, code blocks        |
| `--color-muted`                                                             | Secondary text, section headings, hints                     |
| `--color-border`                                                            | Separators and card borders: decorative only                |
| `--color-control`                                                           | Border of fields and buttons, switch when off               |
| `--color-accent`                                                            | Focus ring, links, switch when on, active favorite          |
| `--color-error`, `--color-warning`, `--color-success`                       | Fail, to review and pass, each with a `-surface` background |
| `--tone-seo`, `--tone-accessibility`, `--tone-development`, `--tone-visual` | Tile of a tool, by group, each with a `-surface` background |

### Themes

Three palettes, each with a light and a dark version: **Atelier** (paper and wood, the default, in light mode), **Ardoise** (slate and blue) and **High contrast** (`contrast`). The user picks the palette, and System, Light or Dark.

| Token                          | Atelier light | Atelier dark | Ardoise light | Ardoise dark | Contrast light | Contrast dark |
| ------------------------------ | ------------- | ------------ | ------------- | ------------ | -------------- | ------------- |
| `--color-text`                 | `#161a22`     | `#f1eee7`    | `#0f172a`     | `#eef2f7`    | `#000000`      | `#ffffff`     |
| `--color-background`           | `#f5f2ec`     | `#14161c`    | `#f4f6f9`     | `#0f141c`    | `#f0f0f0`      | `#000000`     |
| `--color-surface`              | `#ffffff`     | `#1c1f27`    | `#ffffff`     | `#171d27`    | `#ffffff`      | `#121212`     |
| `--color-hover`                | `#ebe6dc`     | `#262a35`    | `#e8ecf2`     | `#212938`    | `#e3e3e3`      | `#1f1f1f`     |
| `--color-muted`                | `#454a55`     | `#bfc2ca`    | `#434d5e`     | `#b6bfcd`    | `#3a3a3a`      | `#d0d0d0`     |
| `--color-border`               | `#d9d2c4`     | `#353a47`    | `#d5dbe5`     | `#2f3949`    | `#767676`      | `#8a8a8a`     |
| `--color-control`              | `#7a7262`     | `#8a90a0`    | `#687286`     | `#7d8899`    | `#666666`      | `#9a9a9a`     |
| `--color-accent`               | `#6e3f16`     | `#e6b882`    | `#1945ad`     | `#9dbcff`    | `#004a41`      | `#5eead4`     |
| `--color-accent-surface`       | `#f5e9da`     | `#30281f`    | `#e5ecfc`     | `#1c2a45`    | `#dcf3ef`      | `#0d2e2a`     |
| `--color-warning`              | `#6b4100`     | `#f3c66f`    | `#6e4203`     | `#f5c86f`    | `#633d00`      | `#fcd34d`     |
| `--color-warning-surface`      | `#fbefd5`     | `#33291a`    | `#fdf0d5`     | `#33291a`    | `#fff0cc`      | `#2e2400`     |
| `--color-error`                | `#8f1a1a`     | `#ffb4ab`    | `#951518`     | `#ffb5b5`    | `#8c0000`      | `#ffa3a3`     |
| `--color-error-surface`        | `#fbe9e7`     | `#3d1f1c`    | `#fde8e8`     | `#3b1d20`    | `#ffe6e6`      | `#330d0d`     |
| `--color-success`              | `#1b5428`     | `#a9dca3`    | `#0f5029`     | `#95dcac`    | `#074d19`      | `#86efac`     |
| `--color-success-surface`      | `#e6f1e4`     | `#1c2e1f`    | `#e1f3e7`     | `#183021`    | `#e1f5e5`      | `#0d2614`     |
| `--tone-seo`                   | `#6e3f16`     | `#e6b882`    | `#7d3510`     | `#ffbd91`    | `#733600`      | `#fdba74`     |
| `--tone-seo-surface`           | `#f5e9da`     | `#30281f`    | `#fbeadf`     | `#3a2618`    | `#fff0e0`      | `#2e1a08`     |
| `--tone-accessibility`         | `#18533f`     | `#98ddc4`    | `#0d5750`     | `#8adfd0`    | `#004a41`      | `#5eead4`     |
| `--tone-accessibility-surface` | `#e0f0e8`     | `#1a2f28`    | `#dcf2ee`     | `#15302c`    | `#dcf3ef`      | `#0d2e2a`     |
| `--tone-development`           | `#2b3a6b`     | `#bdc9f1`    | `#41259a`     | `#c9bcfd`    | `#283788`      | `#b4c0fd`     |
| `--tone-development-surface`   | `#e5e9f5`     | `#232a40`    | `#ece6fb`     | `#28224a`    | `#e4e8ff`      | `#161c3d`     |
| `--tone-visual`                | `#6b2a66`     | `#ebb4e4`    | `#86195f`     | `#f7b1dc`    | `#6d1259`      | `#f5b0e6`     |
| `--tone-visual-surface`        | `#f4e6f2`     | `#35223a`    | `#fbe6f3`     | `#3b1c31`    | `#fde6f6`      | `#2f0f29`     |

In every theme, the text and status colors have a contrast of at least 7:1 on the background, surface and hover colors and on their own `-surface`, and `--color-control` at least 4:1 on the background and the surface. Keep these levels when changing a color. `--color-border` is far lower in Atelier and Ardoise: never use it as the only way to see a control.

A color changed in `components/base.scss` must also be changed in `utils/overlay-colors.ts` (what Panoplie draws in the page) and in `components/palette-setting.scss` (the previews).

## Typography

- Font: [Figtree](https://github.com/erikdkennedy/figtree), through `--font-text`, chosen to go with the letters of the logo. Its file is in `assets/fonts/`, and the website has its own copy: nothing is loaded from another site. Characters it does not have fall back to `system-ui`. In the extension, `size-adjust: 104%` gives the small texts the width that the sizes and spacings below were drawn for: change it before changing sizes one by one. The website, whose texts are larger, does not need it. Code, addresses, selectors and raw values: `ui-monospace, monospace`.
- What is drawn in the inspected page (badges, menus, labels) keeps `system-ui`: loading a font there would leave a trace. The PDF files keep Roboto, which has more alphabets.
- Base size: 0.875rem on `body`, with a line height of 1.45.

| Use                                     | Size      | Weight          |
| --------------------------------------- | --------- | --------------- |
| Value of a counter                      | 1.75rem   | 700             |
| Screen title                            | 1.0625rem | 700             |
| Verdict title                           | 1rem      | 700             |
| Body, row name, setting label           | 0.875rem  | 400, 500 or 600 |
| Dense text, help, buttons in a tool     | 0.8125rem | 400 or 500      |
| Hint, description of a row, chip, table | 0.75rem   | 400 or 500      |
| Section heading                         | 0.9375rem | 700             |

- A few small labels are still at 0.6875rem or less. Do not add more: 0.75rem is the smallest size for a new text.
- Numbers that line up or change use `font-variant-numeric: tabular-nums`.
- Long values (addresses, selectors) use `overflow-wrap: anywhere`: nothing may scroll sideways.
- Section headings are in sentence case. A few small labels inside a tool are still uppercase through the CSS: write them normally in the translations.

## Space, shapes and depth

- Units: `rem`, never `px`, even for borders (0.0625rem). Stylelint checks the sizes and spacings.
- Spacing scale: 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 1 and 1.25rem. The most common gaps are 0.5rem between related items and 0.75rem between the blocks of a tool.
- Screens have a padding of 1rem. Rows have a padding of 0.625rem 0.75rem.
- Spacing comes from the `gap` of the parent, not from margins.

| Shape                                 | Radius                        |
| ------------------------------------- | ----------------------------- |
| Card, list, banner, search field      | `--radius-card` (0.875rem)    |
| Group of options, code block          | `--radius-control` (0.625rem) |
| Button, small tile, option of a group | 0.5rem                        |
| Tooltip, small control                | 0.375rem                      |
| Chip, switch                          | 62.4375rem                    |

- Borders are 0.0625rem solid. A dashed border means an empty state.
- Counters share one card: only the number takes the color of its status, and only when it counts something.
- Depth: `--shadow-card` on every card, `--shadow-raised` for what floats. Both are off on paper.

## Layout

- **Header**: sticky, 3rem high, with the back button or the logo, the title (`h1`), then icon buttons: what is specific to the screen first, then the guided tour and the settings on the home, then the display switch and, in the side panel only, the button that closes it, which stays available above the dialog of a changed page. These two always come last, so that they stay in the same corner on every screen. `scroll-padding-top` keeps the focused element from going under it.
- **Home**: the logo and the name in the header open the website, then page effects banner, search, favorites (large tiles with the short name under, and an edit mode that draws the places of the grid, to remove them or to drag them from place to place; clicking one, then a place, does the same without dragging), then all the tools, one tab per group. A search hides the favorites and the tabs, and looks through every group.
- **Welcome**: shown until a choice is made, then never again. The footer holds the credits and the language, under its own name, for someone who gets the wrong one. One flat card per profile (`utils/profiles.ts`), in a single tone, with the icons of its tools, which replace the favorites, and one dashed card to start without any. The setup, then the guided tour, follow. The same cards stay reachable from the Profiles button, next to the favorites of the home. There, the dashed card creates a profile, each profile of the user can be edited, and favorites that are in no profile can be saved as one before they are replaced.
- **Setup** (`components/SetupDialog.tsx`): a dialog over the home, once, after the choice of a profile, with the logo and the glow of the welcome screen. It recommends the two features that need the access to all sites, never turned on without a click, then offers the theme, the highlight color and the language. Each choice is saved at once: the button and Escape both lead to the guided tour. It comes back if Panoplie is closed before its end (`setupPending`).
- **Guided tour**: after the setup, and again from the question mark of the home. Built with Driver.js in `components/tour.ts`: it starts on the home, on the SEO tab, shows the tab of the heading map, opens it to read a real result, and comes back. Each step points at one element, most of them marked with `data-tour`. It closes with its cross or with Escape, never with a click beside it.
- **Settings**: three groups (display, shortcut and backup, about). The reset closes the second one, in the error color, and asks for a second click. One control per row, a help text only when the control does not speak for itself, then the privacy promise on a green surface and, centered at the very end, the signature: logo, name, version and credits.
- **Tool**: large tile, description and rescan button on one line, then the tool, then one card with the highlight color and the folded documentation.
- **Groups in a tool**: summary (address, counters), options and results, guides, footnote. 1.5rem between two groups, 0.625rem inside one, so that the groups can be seen.
- **Value read in the page** (title, meta description, alternative text, field label): the first thing seen in its row, through `components/PageValue.tsx`: 1rem and 600 on `--color-accent-surface`, without a border. What Panoplie says about it stays under, small and muted. A missing value is a dashed box.
- **Results**: one card with a row per result, never one card per result. Only the icon takes the color of the status, the text stays in the text color. A passing result shows its icon alone, with its status as hidden text.
- **Same figure, once**: `FilterTabs` shows no count under counters that already give it.
- **Help of a switch**: under it in the same card, in `.switch-group__help`, never as loose paragraphs around it.
- A tool that is also a direct tool, such as the color comparator, shows it first.
- **Report**: a page header with the title of the inspected page, then two columns: a contents list that stays in view, by family of tools, and one card per section. The totals come first, then the sections that hold problems, each with its first problem. In a section, problems come before what is fine, and more than five passing lines fold, as do the code, the tags and the share previews. A plain fact (a weight, a font) has no status and is not counted. Printed, the cards become plain blocks, with the light colors of the palette, and every folded part opens.
- **Report as PDF** (`components/report-pdf.ts`): built by pdfmake, in the light colors of the default palette. Totals, priorities and a contents list with page numbers come first, then the same sections as the report, without the share previews. The texts use Roboto, which has no Asian or Arabic letters and no emoji: the report then names the missing characters, and the print window keeps them.
- **Image editor**: a full window. File name and export at the top, tools on the left, options of the current tool above the image, undo and zoom at the bottom. Shift makes strokes straight and shapes regular. A selection frame only shows with the select tool, never while drawing. Single-letter shortcuts only work while the focus is in the tools or on the image (WCAG 2.1.4).

## Components

| Need                                | Use                                                   |
| ----------------------------------- | ----------------------------------------------------- |
| Overall result of a tool            | `VerdictBanner`                                       |
| Counts by status                    | `StatCounters`                                        |
| Status of one result                | `StatusIcon`, next to a neutral text                  |
| Filter a list                       | `FilterTabs`                                          |
| List of results                     | `.result-list` (`components/result-list.scss`)        |
| Turn something on or off            | `Switch`, `grouped` in a `.switch-group` card         |
| Choose one of a few short options   | `SegmentedControl`                                    |
| Show JSON, as a tree or raw         | `JsonViewSwitch`, `JsonTree` and `JsonCode`           |
| Choose in a longer list             | A native `<select>`, as for the language              |
| Short status next to a text         | `.chip`, `.chip--warn`, `.chip--fail`                 |
| Nothing to show                     | `EmptyState`, with the pass tone when it is good news |
| Loading, error or rescan of a page  | `PageScanStatus`, `Loader`                            |
| Error of an action                  | `ErrorText`                                           |
| Result of an action (copied, saved) | `StatusText`                                          |
| Explain an issue and how to fix it  | `IssueGuides`                                         |
| Name of an icon button              | `Tooltip`, with the same text as its `aria-label`     |

### Buttons

All the action buttons, and the links that look like one, use the `.button` block of `styles/button.scss`, in shotbrush-core. A screen only adds a class of its own to place a button, never to restyle it.

- **`.button`**: the default, 2.25rem high, 0.5rem radius, surface background, `--color-control` border, weight 500. Never a pill: that shape is for chips and switches.
- **`.button--primary`**: full width, 2.75rem high, text color as background. At most one in view, for the action that starts the tool.
- **`.button--small`**: 1.75rem high, for an action inside a card, a row or a heading.
- **`.button--icon`**: a square, always with a tooltip and an `aria-label`.
- **`.button--quiet`**: no visible border or background, for the icon buttons of the header and of the lists.
- **Row**: a full-width button in a list, at least 2.75rem high (less in dense trees such as the heading map), whose whole surface is clickable.

### States

- Hover: `--color-hover` as background.
- Focus: `outline: 0.125rem solid var(--color-accent)`, with an offset of 0.125rem, or -0.125rem inside a card that hides what overflows.
- Selected: `--color-text` as background in a group of options, surface and shadow in `FilterTabs`.
- Disabled: reduced opacity and default cursor. A disabled row that says why, such as the rating link of the settings, takes `--color-muted` instead, to stay readable.

## Icons

- [Lucide](https://lucide.dev) only, through the `Icon` component: 1.125rem, or 1rem with `small`, with a stroke of 1.75.
- Icons take the color of the text and are hidden from screen readers: the text or the `aria-label` gives the meaning.
- Status icons come from `statusIcons`: a circled check, a triangle and a circled cross.
- Each tool has one icon, set in `utils/tools.ts` and shown by `ToolTile`.

## Motion

- Short and rare: 0.12 to 0.2 seconds. Only the loader runs in a loop.
- Every animation, transition and smooth scroll stops with `prefers-reduced-motion: reduce`.

## What Panoplie draws in the page

- Outlines: 2 px in the highlight color chosen by the user, 3 px radius, a light tint of that color inside. Dashed when there is an issue, 4 px when selected.
- Labels: 600 12px/20px `system-ui`, above the outline, on the highlight color, in ink or white depending on how light that color is.
- Page effects badge: a 44 px round button at the bottom right, in the colors of the palette, opening a panel at most 300 px wide.
- Image opened alone in a tab: the edit button stands above the info button, both 44 px round.
- Screenshot: a menu, a countdown and a loader, in the colors of the palette. The menu and the loader stand at the bottom center, the countdown in the middle, and clicks go through it.
- Ruler: 2 px lines in the highlight color, dashed when they only extend a block, the distance in a label, and a help bar at the bottom center.
- Column grid: columns tinted with the highlight color, over the page but under the ruler and the menus. Clicks go through it.
- Sizes are in `px` here: the `rem` of the page is not ours.

## Text

- Short, direct sentences, with no jargon when a plain word exists. Say what was found, then what to do.
- Name the control by its effect: "Copy the headers", not "OK".
- In French, address the user as "vous".

## CSS and BEM

Our styles must coexist with any page CSS and stay predictable. Flat, low-specificity, context-free classes are easy to read, override and reuse.

- Class names follow BEM in kebab-case: `.block`, `.block__element`, `.block--modifier`, `.block__element--modifier`.
- Never chain elements (`.card__title`, not `.card__header__title`).
- A modifier always comes with its base class (`class="btn btn--primary"`).
- Keep specificity low: target BEM classes only, no ID selectors, no nested tag selectors. Limit SCSS nesting to pseudo-classes, pseudo-elements and states.
- A block stays independent of its context: no outer margins on a block. Spacing is handled by the parent or a dedicated element.

Stylelint checks the naming, the units and the specificity (`npm run lint:css`).
