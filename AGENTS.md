# AGENTS.md

Instructions for AI coding agents (Claude, Codex, Copilot, Cursor, Gemini and others) working on this repository. Human contributors should follow the same rules.

## Where to look

This file holds what every change needs. Read the matching file **before** you start on one of these subjects:

| Before you                                                           | Read                                                                                |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Add or change a tool, or code that runs in a web page                | [docs/TOOLS.md](docs/TOOLS.md)                                                      |
| Use a browser API, a permission or a network request, or try a build | [docs/BROWSERS.md](docs/BROWSERS.md)                                                |
| Change the interface: styles, components, icons, texts               | [docs/DESIGN.md](docs/DESIGN.md) and [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) |
| Prepare or package a version                                         | [docs/RELEASE.md](docs/RELEASE.md)                                                  |

When a change makes one of these files wrong, update it in the same change.

## Project

Panoplie is a cross-browser extension that gathers everyday tools for web developers, SEO specialists and accessibility auditors in a single place, so they no longer need a dozen separate extensions.

- Targets: Chrome (primary), Firefox and Edge, with one codebase.
- Distribution: the browser stores, and the GitHub releases for those who do without them.
- License: [Mozilla Public License 2.0](LICENSE). The code is public, at <https://github.com/MartialEscudero/panoplie>.
- Languages: the interface is available in French, English, Spanish and German.
- The website, [panoplie.app](https://panoplie.app), lives in `website/`: a landing page, the list of the versions, the privacy policy and the legal notice.

## Status

Panoplie is in production: every change on `main` can reach the users with the next version. The version in `package.json` is the reference. Only the maintainer raises it.

Every tool listed in [docs/TOOLS.md](docs/TOOLS.md) is built and works in Chrome, Edge and Firefox. A store without an address in `utils/support-links.ts` has its rating button disabled: the address is added once the listing exists.

## Stack

- [WXT](https://wxt.dev) for the extension (one build per browser: Manifest V3 in Chrome and Edge, Manifest V2 in Firefox).
- React and TypeScript for the extension UI.
- SCSS with BEM naming for styles.
- Native HTML first. For complex accessible widgets that native HTML does not cover (tabs, tooltips, menus), unstyled Radix Primitives, styled with our own SCSS and BEM. No Tailwind and no shadcn/ui, which would replace BEM with utility classes.
- [Lucide](https://lucide.dev) icons through `lucide-react`.
- [Driver.js](https://driverjs.com) for the guided tour (`components/tour.ts`).
- [pdfmake](https://pdfmake.github.io/docs/) for the PDF of the report (`components/report-pdf.ts`) and of the image editor (`editor/image-pdf.ts` in shotbrush-core), loaded only when it is asked for. Its types are the few lines of `utils/pdfmake.d.ts` in shotbrush-core.
- `@wxt-dev/i18n` for translations, on top of the native `browser.i18n` system.
- ESLint (with `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y-x`), Prettier, Stylelint (BEM checked by `selector-class-pattern`) and Vitest.
- npm as package manager. Node LTS, pinned in `.nvmrc` (run `nvm use`).

## Commands

```bash
npm install
npm run dev            # Chrome, with hot reload
npm run dev:edge
npm run dev:firefox
npm run build          # Chrome production build
npm run build:edge
npm run build:firefox
npm run zip            # store packages
npm run screenshots    # images of the store listings and share images of the website, with Google Chrome
npm run typecheck
npm run lint
npm run lint:css
npm run format
npm run format:check
npm run test
npm run check          # every check, and the Chrome and Firefox builds
make                   # the list of the short commands of the Makefile
```

The website has its own commands, to run in `website/`: `npm install`, `npm run dev`, `npm run build`. `.github/workflows/website.yml` builds it on every change and publishes it to GitHub Pages from `main`.

## Architecture

- `entrypoints/`: WXT entry points (background, popup, side panel, report page, image editor, capture, ruler and media scripts, and the offscreen page that reads local files in Chrome).
- `tools/<tool-name>/`: one folder per tool, holding its UI and its page logic. A tool must not import another tool: what several tools share goes to `utils/` or `components/`.
- [shotbrush-core](https://github.com/MartialEscudero/shotbrush-core), a package of its own: the engine of the screenshot and of the image editor, shared with the ShotBrush extension. It holds their code, their texts and the components they use. A file that only exports something of the engine, such as `components/Tooltip.tsx`, is there so that the tools import everything from one place. `package.json` names its version, by its tag on GitHub. To try a change of `../shotbrush-core` before its release, run `make engine`; `make install` puts the released version back.
- `components/`: shared React components.
- `utils/`: shared logic that is not a component.
- `utils/settings-exports/`: the settings export of a fresh install, one per version of the file format, imported by the tests. Once a version is released, never edit its file: when the format changes, raise the version, keep `parseSettings` able to read the older ones, and add the new export. Users must always be able to import an old backup.
- `locales/`: translation files, one per language.
- `assets/fonts/`: the font of the interface.
- `public/`: icons and static assets.
- `brand/`: the logo in every version (icon, symbol, full logo, loader), with its rules in `brand/README.md`.
- `store/`: the texts and the screenshots of the store listings, one per language, and the answers to the store forms, permission by permission.
- `scripts/store-screenshots/`: makes the images of `store/screenshots/` again, and the share images of the website (`website/public/og/`). It opens the Chrome build next to a made-up site and captures the real tools, in every language. Its texts are in `texts.mjs`.
- `website/`: the static site, built with [Astro](https://astro.build) in four languages. It has its own `package.json` and is not part of the extension package. Its texts are in `website/src/i18n/`, its store links and its statistics in `website/src/config.ts`. A change to what the extension reads, keeps or requests must also reach its privacy policy, in every language.
- `docs/`: the detailed rules, by subject.

The same React app is rendered either in the popup or in the side panel. The side panel is the default, and the user can pick the popup in the settings.

## Rules

Each rule comes with its reason, so you can tell when it applies and when it does not. If a rule seems to block a legitimate need, ask instead of working around it.

### Never break these

The files of `docs/` give the details and the reasons. These rules hold even if you did not open them:

- **Privacy**: no analytics, no tracking, no data collection. No network request unless a tool needs it, and only to the page or resource being inspected. No remote code.
- **Permissions**: request the minimum, justify each one by a feature, and explain any new one in the pull request.
- **Inspected page**: leave no trace. No global variables, no lasting changes, nothing that takes focus or alters the accessibility tree.
- **Injected functions**: no imports and no outer variables, only their arguments.
- **Browsers**: use `browser` from `wxt/browser`, never `chrome.*`, and test in Chrome and in Firefox.
- **Accessibility**: WCAG 2.2 level AA. Semantic HTML, full keyboard use, a visible focus, a label on every control, never color alone.
- **Styles**: BEM classes in SCSS, colors from the tokens of `components/base.scss`, sizes in `rem`.

### Code style

- Keep it simple and direct. No abstraction, wrapper or generic code for hypothetical future needs. The code must stay easy to read for occasional open source contributors.
- Handle errors explicitly. Never use an empty `catch` or a silent fallback that hides a bug. An inspection tool that swallows an error shows wrong results with no warning.
- No debug logs (`console.log`), unused imports or commented-out code in committed code. They end up in the published package and in the users' console.
- No comments, except a single line explaining a "why" the code cannot show (security, privacy, browser bug workaround, external constraint). Comments that paraphrase the code go stale.
- Do not modify or delete existing comments: they record context that the current task may not know. The only exception is a comment that your change makes wrong: correct it in the same change, because a false comment is worse than none.
- Only change code related to the task. No opportunistic refactoring, renaming or reformatting. Small diffs keep reviews focused and history readable.
- Use the standard hyphen (`-`). Never use the em dash or the en dash, in code, strings or docs. This is the maintainer's typography choice, kept consistent across the project.

### Translations

- Every user-facing string goes through i18n. No hardcoded text in components. A hardcoded string shows up untranslated for every user of another language.
- The texts of the capture and of the image editor are in `locales/` of shotbrush-core. `loadLanguage` gives it the language of Panoplie.
- Add each new key to every locale file in the same change. A missing key displays its raw name to users.
- Import `i18n` from `@/utils/i18n`, never from `#i18n`. Only the first one follows the language chosen in the settings.

### Tests

- Cover pure logic (`analyze.ts`, parsers, formats) with Vitest, in a `.test.ts` file next to it.
- A tested module, and what it imports, uses relative paths such as `'../../utils/url'`: Vitest does not know the `@/` alias. Type-only imports are not concerned.

### Dependencies

- Do not add a dependency without the maintainer's approval. Prefer native browser and platform APIs. Every dependency adds weight to the package, widens the supply chain attack surface and gives store reviewers more code to check.
- When a dependency ships inside the extension package, add its license text to `public/THIRD_PARTY_LICENSES.txt`. Most open source licenses require the notice to travel with the code, and the build does not copy it from `node_modules`.
- Always use the latest supported version (LTS when available) with no known vulnerability. Run `npm audit` after any install and report issues instead of ignoring them. An extension runs on every page its users visit, so a vulnerable dependency exposes all of them.
- Some packages are held below their latest major version on purpose: TypeScript stays on 6.x because `typescript-eslint` does not support 7 yet, and Sass stays on 1.x because Vite only supports Sass 1. Check these constraints again before upgrading.

### Before saying a task is done

Each browser gets its own build, so a change can pass in Chrome and fail in Firefox. Edge shares the engine of Chrome: `make check` adds its build. Run and fix everything you broke:

```bash
npm run check
```

It runs the typecheck, both linters, the format check, the tests and the Chrome and Firefox builds. The CI (`.github/workflows/ci.yml`) runs the same script on every pull request, push to `main` and version tag, whatever tool wrote the change, along with `npm audit` and the store packages.

### Git

- Never commit or push unless explicitly asked. The maintainer reviews every change before it enters the history.
- Never run destructive commands (`rm -rf`, `git reset --hard`, `git push --force`, branch deletion) without explicit confirmation. They lose work that cannot be recovered.
- Never publish to the stores (`wxt submit`). Publishing is irreversible and stays a manual decision of the maintainer.
- Commit messages are in English, with a space before the colon: `type : description` (for example `feat : add heading map tool`). A consistent format keeps the history readable and the changelog easy to write.
- Allowed types: `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `build`, `ci`, `chore`, `perf`.
- Do not add `Co-Authored-By` trailers. This is the maintainer's choice for the commit history.
