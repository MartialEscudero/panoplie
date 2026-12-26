# Browsers, permissions and privacy

How one codebase works in every browser, what the extension is allowed to do, and how to try a build.

## Cross-browser

- Use the `browser` object from `wxt/browser`, not `chrome.*`. It gives the same promise-based API in every browser, which is what keeps one codebase working in Chrome, Edge and Firefox.
- Feature-detect any API that is not available everywhere (for example `sidePanel` vs `sidebarAction`, `EyeDropper`, `contentSettings`) and provide a fallback or hide the feature. Browsers do not ship the same extension APIs, and a missing API must hide a feature, not crash the extension.
- Test every change in Chrome and in Firefox at least. They are the two engines with the largest API differences: a change that works in one often breaks in the other. Edge uses the engine of Chrome: try it there too when a change touches the side panel, the settings pages of the browser or the store links.
- Chrome and Edge get a Manifest V3 build and Firefox a Manifest V2 one. An API or a manifest key can differ between the two: check both.

## Variables of the page

Injected functions run apart from the scripts of the page and do not see its variables. Only the dataLayer tool needs them: it passes `'MAIN'` to `runInTab`, which Firefox accepts since version 128. This is why Panoplie does not install on an older Firefox (`strict_min_version` in `wxt.config.ts`): raise this version when a tool needs a newer one. There, the function shares everything with the page: read only, never call what the page has written (a getter, a function), and treat the answer as untrusted text.

## Permissions, privacy and store policies

- Request the minimum permissions. Prefer `activeTab` and `scripting` with on-demand injection, and use optional host permissions for features that must run automatically. Stores review extensions that can read every site much more strictly, and users trust them less.
- Justify every permission by a feature and explain new permissions in the pull request. Store reviewers ask for this justification at each submission.
- No remote code: all executed code ships inside the extension package. Manifest V3 and store policies forbid remote code, and a violation gets the extension rejected or removed.
- No analytics, no tracking, no data collection. No network request unless a tool needs it to do its job, and only to the page or resource being inspected. Panoplie reads the pages it inspects, often private or unpublished ones, so users must be able to trust that nothing leaves their browser.
- Requests to the addresses a page links to (broken links, robots.txt, sitemaps) are sent without cookies, and those to other sites only after the user grants access to each of them, access that is removed once the check is done. Ask for it with `withSiteAccess`, which gives it back even if the panel, the background or the browser stops during the check. A check must never act as the signed-in user, for example by following a "log out" link.

## Screenshots

- `captureVisibleTab` works with `activeTab`, on the tab in front only. Chrome allows two captures per second: a full page takes about half a second per screen. Both browsers use the same scroll and stitch method, because many images only load once they are scrolled to.
- The Screenshot tool has no screen in the panel: it closes the panel, which takes a part of the width of the page, and shows its menu in the page. Firefox only closes its sidebar during the click or the shortcut, before any `await`. For a shortcut, Chrome closes the panel with `sidePanel.close`, missing from older versions: the capture then keeps the width left by the panel.
- The loader shown while the page scrolls must not end up in the image. It is hidden for the first and the last screen. For the others, the next screen starts higher and covers the strip where it stands (`loaderSpace` in `capture/loader.ts` of shotbrush-core).
- Captures stay in the memory of the background until the editor reads them, and are never stored: they can show private data.
- The screens of a full page are sent to the editor one by one, because Chrome limits the size of a message.

## Clipboard and local files

- The paste button of the image editor reads the clipboard with `navigator.clipboard.read()`. Chrome shows no clipboard prompt in the side panel, so the button asks for the optional `clipboardRead` permission. Firefox shows its own "Paste" button and needs none. Pasting with the keyboard needs nothing in either browser.
- The buttons shown on an image opened alone need one more agreement for local files: "Allow access to file URLs" in Chrome, and the access to local files in the permissions of the extension in recent versions of Firefox. `utils/use-media-badges.ts` reads `isAllowedFileSchemeAccess()` to explain it. No extension can ask for it: the only way is to explain where to turn it on. Older versions of Firefox always answer `false`, even though they show the buttons.

## Access to a site in Firefox

Firefox applies a header rule (`declarativeNetRequest`) only with access to the site, and drops `activeTab` when a page reloads. Tools that need such a rule ask for the access with `requestSiteAccess`, and the background alone gives it back, once no rule needs it and Panoplie is closed or the site is left. Giving it back earlier makes the open panel unable to read the page.

## Trying a build

While coding, `npm run dev`, `npm run dev:edge` and `npm run dev:firefox` rebuild the extension at each change. Load their folder once, as below: its name ends with `-dev`.

To try a production build, run `npm run build`, `npm run build:edge` or `npm run build:firefox`, then:

- **Chrome**: open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick `.output/chrome-mv3`.
- **Edge**: the same in `edge://extensions`, with `.output/edge-mv3`.
- **Firefox**: open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and pick `manifest.json` in `.output/firefox-mv2`. The add-on goes away when Firefox closes. Do not pick `.output/firefox-mv2-dev`, left by the development mode and often out of date.

After a new build, reload the extension on the same page, then reload the tabs to test. The CI also attaches the store packages to each run whose checks pass.
