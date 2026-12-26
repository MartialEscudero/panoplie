# Tools

What each tool does, how a tool is built, how to add one, and the rules for the code that runs in web pages.

## List

- SEO: title, meta description, canonical, robots, hreflang.
- Structured data: the JSON-LD blocks of the page, as a tree or raw.
- Share preview: the link card of Facebook, X, LinkedIn, Bluesky, WhatsApp, Messages, Telegram, Slack and Discord, in light and dark and in each format (large image, small image, no image), with missing tags and a check of the shared image. The rules that pick the format are in `formats.ts`.
- Heading map: the outline of all `h1` to `h6` headings of the page.
- Screenshot: capture the visible page, an area or the full page, now or after a countdown, from a menu in the page. The result opens in the image editor.
- Image editor: crop, arrows, shapes, text, numbered steps, highlighter, blur, magnifier and a backdrop (colored margin and shadow) in a new tab (`editor.html`), and export as PNG, JPEG, WebP or PDF, at full size or reduced. The magnifier enlarges the blurred image, never what a blur hides or what the crop removed. It opens a capture, an image chosen by the user or an image opened alone in a tab. The browser asks before closing the tab until the image, even unchanged, has been copied or downloaded.
- Color picker: pick a color anywhere on the page.
- Ruler and grid: the distances between two blocks or along a drawn line, and a column grid over the page.
- Editable page: correct the texts right in the page, then restore them.
- Media info: when an image or a video is opened alone in a tab, show its weight, dimensions and metadata.
- Tab order: visualize the keyboard focus path of the page.
- Toggles: disable the JavaScript or the CSS of the page.
- Images without `alt`: text alternatives of images, SVG, image buttons and image map areas.
- Landmarks map: the ARIA regions of the page and their issues.
- Contrast: the contrast ratio of every text, and a two-color comparator.
- Broken links: links that fail, redirect or point to a missing anchor.
- robots.txt and sitemap: whether robots may crawl the page, and the site maps.
- HTTP headers: status, SEO, cache and security headers of the page, and the redirect chains of its http, https, www and bare addresses.
- Target size: links and buttons under 24 × 24 px that are too close to other targets.
- Form filler: fill the empty fields of one form or of the whole page with made-up data, without sending it.
- Forms: fields without a label, missing or invalid `autocomplete`, radio buttons outside a named group.
- Text spacing: apply the WCAG 1.4.12 spacing and find the text it cuts.
- Reflow: show the page in a frame 320 px wide, and find what scrolls horizontally.
- Vision simulator: color blindness, achromatopsia and blurred vision filters on the page.
- Fonts: font families used in the text, declared web fonts and font files.
- Perceived performance: LCP, CLS, INP, FCP and TTFB measured in the page, with no request.
- dataLayer and tags: what the page pushed to its `dataLayer`, the hits it sent to GA4, its marketing and analytics tags with their ids, and its Google consent choices. The list follows the page while the tool is open, by reading it again: nothing is wrapped or added in the page.
- Full report: chosen sections in a new tab, exported as Markdown or PDF, or printed.

## Structure of a tool

Each tool has its own folder, `tools/<tool-name>/`, holding its UI and its page logic. A tool must not import another tool. Logic shared by several tools goes to `utils/` or `components/`, for example `utils/element-overlay.ts`, which outlines page elements for most of the audit tools, or `utils/page-picker.ts`, with which the ruler lets the user choose a block of the page.

The screenshot and the image editor are the exception. Their code, their texts and the components they use are in [shotbrush-core](https://github.com/MartialEscudero/shotbrush-core), the engine shared with the ShotBrush extension. `tools/image-editor/` only holds the screen of the tool in the panel, and `utils/capture-app.ts` what Panoplie gives to the engine: its badges, its language and its colors. A fix of the capture or of the editor is made in the engine, and reaches Panoplie with a new version of it in `package.json`.

A tool usually splits into:

- `collect.ts`: a function injected into the page with `runInTab`.
- `analyze.ts`: a pure analysis of what was collected, covered by Vitest tests in `analyze.test.ts` or `<name>.test.ts`.
- `texts.ts`: its translated messages.
- `guides.ts`: for an audit tool, how to fix each issue, built with `buildGuides` from `utils/issue-guides.ts`.
- `<Name>Tool.tsx`: its screen, and its styles in a `.scss` file.

## Adding a tool

1. Create the folder and the files above.
2. Declare the tool in `utils/tools.ts`: its id in `ToolId`, then its group and its icon in `tools`.
3. Link its screen in `toolViews`, in `components/ToolScreen.tsx`. Add it to `highlightTools` if it outlines elements in the page.
4. Add its documentation links in `utils/doc-links.ts`.
5. Add its texts to every file of `locales/`, starting with `tools.<id>.name`, `short` and `description`.
6. If it belongs in the full report, add it to `utils/report-sections.ts`, `utils/report.ts` and `utils/report-audits.ts`.
7. If it changes the page, declare its effect in `utils/page-effects.ts`.
8. Add it to the list at the top of this file, and test it in Chrome and in Firefox.

Read [DESIGN.md](DESIGN.md) and [ACCESSIBILITY.md](ACCESSIBILITY.md) before building the screen, and [BROWSERS.md](BROWSERS.md) before using a browser API or a permission.

## Code injected into web pages

- Functions run in the page with `runInTab` (`scripting.executeScript`) are serialized: no imports and no outer variables, only their arguments. Mark them with the comment `// Injected into the page: no imports and no outer variables.`
- Render overlays inside a Shadow DOM, so the page CSS and ours never leak into each other. Without it, overlays look broken on some sites and our styles can change the page being audited.
- Never break the inspected page: no global styles, no global variables, no lasting DOM changes. Users run Panoplie on their own sites, production included, and a tool that changes the page distorts what they measure. The only exception is a tool whose purpose is to change the page (toggles, vision simulator, text spacing, reflow, column grid, editable page, form filler): the user turns the effect on, it can be undone, and it is declared in `utils/page-effects.ts` so that the banner and the badge in the page show it. The form filler declares none: what it writes stays in the fields, as if the user had typed it, and it never submits a form.
- Clean up everything when a tool is turned off, for the same reason.
- A full page capture scrolls the page, and holds its sticky and fixed elements for a few seconds: without it, they would come back on every screen of the image. `capture/page.ts`, in shotbrush-core, puts the styles and the scroll position back, even after an error or a cancelled capture.
- A capture hides what is not part of the page: the badges of Panoplie and the help bar of the ruler (`badges` in `utils/capture-app.ts`). A new badge must be added there. The column grid stays in the image, and so do the measures of the ruler in a capture of the visible page.
- A native modal dialog makes the rest of the page inert and covers it. What the capture shows then goes inside the dialog, as a popover (`addToPage` in `utils/page-picker.ts` of shotbrush-core).
- Overlays are visual aids: they must not steal focus or alter the page accessibility tree. Otherwise our own tools would falsify the audits they display, for example a tab order overlay adding focusable elements. The only exception is the capture menu, a dialog that the user opens: it takes the focus, then gives it back.
