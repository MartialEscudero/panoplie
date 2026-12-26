<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo/panoplie-logo-stacked-on-dark.svg" />
    <img src="brand/logo/panoplie-logo-stacked-on-light.svg" alt="Panoplie" width="200" />
  </picture>
</h1>

<p align="center">
  Everyday tools for web developers, SEO specialists and accessibility auditors, in one browser extension.
</p>

<p align="center">
  <a href="https://panoplie.app">panoplie.app</a> by <a href="https://martialescudero.com/?utm_source=panoplie&utm_medium=readme">Martial Escudero</a>
</p>

Panoplie replaces a dozen separate extensions with a single one. Open it next to any page to check its metadata, its structure, its accessibility or its performance.

<p align="center">
  <img src="store/screenshots/en/1-overview.png" alt="Panoplie open in the side panel, next to a web page: a search field, the favorite tools and the list of all the tools." width="800" />
</p>

**Panoplie is free and open source, and your help is welcome.** Fix a translation, improve a tool or suggest a new one: see [how to contribute](#contributing).

Panoplie works in Chrome, Edge and Firefox: see [how to install it](#installing).

## Tools

**SEO and sharing**

- **SEO analysis**: title, meta description, canonical, robots and hreflang.
- **Structured data**: the JSON-LD blocks of the page, as a tree or raw.
- **Share preview**: how a link looks on Facebook, X, LinkedIn, Bluesky, WhatsApp, Messages, Telegram, Slack and Discord, with the missing tags.
- **Broken links**: links that fail, redirect or point to a missing anchor.
- **robots.txt and sitemap**: whether robots may crawl the page, and the site maps.
- **HTTP headers**: status, redirects, cache and security of the page.

**Accessibility**

- **Heading map**: the `h1` to `h6` outline of the page.
- **Images without alt**: text alternatives of images, SVG and image map areas.
- **Landmarks map**: the ARIA regions of the page and their issues.
- **Contrast**: a comparator for two colors, and the contrast ratio of the texts of the page.
- **Tab order**: the path of the keyboard focus.
- **Target size**: links and buttons under 24 × 24 px.
- **Forms**: labels, `autocomplete` and field groups.
- **Text spacing**: apply the WCAG text spacing and see what breaks.
- **Reflow at 320 px**: show the page 320 px wide and find what scrolls sideways.
- **Vision simulator**: color blindness, achromatopsia and blurred vision.

**Development**

- **Disable JS and CSS**: view the page without its scripts or its styles.
- **Form filler**: fill a form with made-up data in one click, to test it.
- **Fonts**: the fonts used, the fonts loaded and their files.
- **Perceived performance**: LCP, CLS, INP, FCP and TTFB.
- **dataLayer and tags**: the events pushed to the `dataLayer`, the hits sent to GA4, the tags of the page and the Google consent choices.

**Visual**

- **Screenshot**: capture the visible page, an area or the full page, with an optional countdown.
- **Image editor**: crop, annotate or blur a capture or your own image, then export it as PNG, JPEG, WebP or PDF.
- **Color picker**: pick a color anywhere on the page.
- **Ruler and grid**: measure the space between two blocks and show a column grid over the page.
- **Editable page**: correct the texts right in the page.
- **Image and video info**: size, dimensions and metadata of a media file opened alone in a tab.

A **full report** gathers the audits you choose, to export as Markdown or PDF.

Panoplie opens in the side panel or in a popup, in light or dark mode, in English, French, Spanish and German.

## Privacy

- No analytics, no tracking, no account. What Panoplie reads in a page is never sent to us or to anyone else.
- Panoplie reads a page only when you open it there. Reading images and videos automatically is optional, and off by default.
- Screenshots are never stored: they are gone once the tab of the editor is closed.
- Some tools send requests to do their job, for example to test links or to read `robots.txt`. They only go to the site you inspect, its resources and the addresses it links to. Requests that test links are sent without cookies.
- Links to our websites carry a fixed tag that says they come from Panoplie, and nothing about you or the page.

| Permission                               | Why                                                                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeTab`, `scripting`                 | Read, mark and capture the page you open Panoplie on                                                                                          |
| `storage`                                | Keep your settings, favorites, profiles and picked colors, which your browser may sync between your devices                                   |
| `declarativeNetRequestWithHostAccess`    | Disable JavaScript, and show the page in a 320 px frame                                                                                       |
| `webRequest`                             | Follow the redirects of a site in the HTTP headers tool                                                                                       |
| `offscreen` (Chrome, Edge)               | Read an image or a video opened from your computer                                                                                            |
| `clipboardRead` (Chrome, Edge, optional) | Paste an image with the button of the image editor, asked on its first use                                                                    |
| Access to sites (optional, on request)   | Test links to other sites, follow redirects, read images and videos automatically and, in Firefox, disable JavaScript or open the 320 px view |

## Installing

[panoplie.app](https://panoplie.app) links to Panoplie on each browser store where it is available. A store keeps it up to date for you.

You can also do without the stores. Download the package of your browser from the [releases](https://github.com/MartialEscudero/panoplie/releases), then:

- **Chrome or Edge**: unzip it, open `chrome://extensions` or `edge://extensions`, turn on Developer mode, choose "Load unpacked" and pick the unzipped folder. Repeat this for each new version.
- **Firefox**: open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and pick the package. Firefox removes it when it closes: only the version of its store stays installed.

### From the source code

You need [Node.js](https://nodejs.org), in the version given by `.nvmrc`. From a copy of this repository:

```bash
npm install
npm run build            # Chrome
npm run build:edge       # Edge
npm run build:firefox    # Firefox
```

Then load `.output/chrome-mv3`, `.output/edge-mv3` or, in Firefox, the `manifest.json` of `.output/firefox-mv2`, in the same way.

## Contributing

Everyone can help, and not only with code:

- **Report a problem** or suggest a tool in the [issues](https://github.com/MartialEscudero/panoplie/issues). For a security flaw, follow [SECURITY.md](SECURITY.md) instead.
- **Improve a translation**: the texts are in `locales/`, one file per language. Those of the capture and of the image editor are in [shotbrush-core](https://github.com/MartialEscudero/shotbrush-core).
- **Improve a tool or add one**: for a new tool, open an issue first to talk about it.

You can work with or without an AI assistant. The rules are the same for everyone:

- [AGENTS.md](AGENTS.md): the project, its commands, its architecture and the rules of every change. Start here.
- [docs/TOOLS.md](docs/TOOLS.md): how a tool is built and how to add one.
- [docs/BROWSERS.md](docs/BROWSERS.md): browser differences, permissions and privacy.
- [docs/DESIGN.md](docs/DESIGN.md): colors, typography and components.
- [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md): the accessibility rules.
- [docs/RELEASE.md](docs/RELEASE.md): how a version is released.

The `Makefile` gives a short name to every command: run `make` to list them.

Work on a branch, run `npm run dev` while coding, then `make check` before opening a pull request: the CI runs the same checks.

## License

Panoplie is released under the [Mozilla Public License 2.0](LICENSE). You may use, change and share it, including in a larger project, as long as the files of Panoplie that you change stay available under the same license.

The licenses of the libraries it includes are in [public/THIRD_PARTY_LICENSES.txt](public/THIRD_PARTY_LICENSES.txt).
