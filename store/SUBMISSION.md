# Store submission

What to paste in the forms of the Chrome Web Store, of Edge Add-ons and of Firefox Add-ons. The steps before and after are in [docs/RELEASE.md](../docs/RELEASE.md). Publishing stays a manual step of the maintainer. When a permission, a tool or a network request changes, update this file in the same change.

## Every store

| Field             | Value                                                                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | Panoplie                                                                                                                                                                            |
| Short description | `extDescription` in `locales/`, 132 characters at most                                                                                                                              |
| Description       | `store/listing/`, one file per language                                                                                                                                             |
| Screenshots       | `store/screenshots/`, one folder per language, in the order of the file names: Chrome takes the first five, Edge all six. Firefox takes one set for every language: the English one |
| Icon              | `public/icon/128.png`                                                                                                                                                               |
| Website           | <https://panoplie.app>                                                                                                                                                              |
| Support           | <https://github.com/MartialEscudero/panoplie/issues>                                                                                                                                |
| Privacy policy    | <https://panoplie.app/privacy/>                                                                                                                                                     |

Never list sites or brands in a description: the Chrome Web Store refused the 1.0.0 for the names of the social networks, as [keyword spam](https://developer.chrome.com/docs/webstore/program-policies/listing-requirements).

`npm run screenshots` makes the images again, to run when the interface changes. It needs Google Chrome: outside macOS, give its path in `CHROME_PATH`. For some languages only: `npm run screenshots -- fr de`.

## Chrome Web Store

- Package: `.output/panoplie-<version>-chrome.zip`
- Category: Developer Tools
- Default language: English

### Single purpose

> Panoplie helps the people who build websites inspect, test and document the web page they have open. Every tool works on that page or on a picture of it: its metadata, structure, accessibility, performance and appearance.

### Permissions

**activeTab**

> Lets Panoplie read and mark the page of the current tab after the user opens Panoplie on it: headings, images, links, forms, contrast and so on. It is also used to capture the visible part of the page for the Screenshot tool. Without it, Panoplie would need permanent access to every site.

**scripting**

> Runs the audits in the page of the current tab, when the user opens a tool. The scripts read the page, draw temporary marks over it, or insert a style sheet the user asked for, such as the WCAG text spacing. One script runs in the world of the page, for the "dataLayer and tags" tool: it reads the dataLayer, the ids of the tags, the Google consent choices and the addresses of the scripts and requests of the page, and changes nothing. All the code is inside the package.

**storage**

> Keeps the settings of the user: language, theme, favorite tools, profiles, export options and the last picked colors. It also keeps the list of the temporary site accesses to give back. The content of the pages is never kept there, except a report: it waits in the session storage until its tab reads it, and is then erased.

**declarativeNetRequestWithHostAccess**

> Used by two tools, on the current tab and site only, with session rules. "Disable JS and CSS" adds a Content-Security-Policy header that blocks the scripts of the page, so that the user sees the page without JavaScript. "Reflow at 320 px" removes the headers that would forbid showing the page in a frame 320 px wide. No request is redirected or recorded. The rules go away when the user turns the tool off or closes the tab.

**webRequest**

> Used by the "HTTP headers" tool only, to show each step of a redirect (address, status, headers), which fetch hides. The listeners exist during the test alone, leave out the requests of the tabs (tabId -1), and keep only the events of the request sent by the extension itself. They do not observe the browsing of the user, and block or change nothing.

**offscreen**

> Reads an image or a video that the user opened from their own computer (file:// address), to show its size, dimensions and metadata. The service worker cannot read it. The file is not sent anywhere.

**sidePanel**

> Shows Panoplie in the side panel, next to the inspected page. This is the default display. The user can pick the popup in the settings.

**clipboardRead** (optional)

> Asked the first time the user clicks "Paste" in the image editor, to paste an image. The clipboard is read only on that click.

**Host permission: `<all_urls>`** (optional)

> Never granted at install. The addresses to test depend on the page the user inspects, so they cannot be listed in advance. "Broken links" and "HTTP headers" ask for the access to the sites they are about to test, and only to those, then give it back at the end of the test. The access to all sites is asked in a single case: when the user turns on one of the two options for media files opened alone in a tab, the information on images and videos or the edit button on images. Both are off by default. They are suggested once, in the setup window shown after the install, which explains the access, and can be changed in their tools.

### Remote code

> No, I am not using remote code.

### Data usage

Tick "Website content" only. Google asks to declare the data an extension handles [even when it stays on the device](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), and Panoplie reads the content of the inspected page. It sends none of it to its author or to a third party. The three certifications then hold:

- No sale or transfer of user data to third parties.
- No use of user data for a purpose unrelated to the single purpose.
- No use of user data to determine creditworthiness or for lending.

The links to our websites carry a fixed tag (`utm_source=panoplie`) with nothing about the user or the page.

### Test instructions

> No account is needed. Open any public web page, click the Panoplie icon, then choose a tool or "Full report". The language can be changed on the welcome screen and in the settings.

## Edge Add-ons

- Package: `.output/panoplie-<version>-edge.zip`
- Category: Developer Tools
- Single purpose, permissions and data use: the answers given to the Chrome Web Store, since both packages ask for the same permissions.

### Notes for certification

Asked at every submission. Answer "Yes" to the question about the info for testers, then paste:

> No account, password or other product is needed. Everything is free and works right after the install.
>
> How to test:
>
> 1. Open any public web page (not an edge:// page or the store, where browsers block extensions).
> 2. Click the Panoplie icon. It opens in the side panel. The first time, a welcome screen lets you choose the language.
> 3. Choose a tool, or "Full report" to run several audits together.
>
> Features that depend on the page or on a permission:
>
> - "Broken links" and "HTTP headers" ask for access to the sites they are about to test, and give it back at the end of the test.
> - "Image and video info" works on an image or a video opened alone in a tab. Its automatic display is optional and off by default. Turning it on asks for access to all sites.
> - "dataLayer and tags" shows results on pages that use Google Tag Manager or Google Analytics.
> - Pasting an image in the image editor asks for clipboard access, on that click only.
>
> Panoplie collects no data and uses no remote code. The source code is public: <https://github.com/MartialEscudero/panoplie>

## Firefox Add-ons

- Package: `.output/panoplie-<version>-firefox.zip`
- Source code: `.output/panoplie-<version>-sources.zip`. Answer "Yes" to the question about minified or bundled code.
- Category: Web Development
- License: Mozilla Public License 2.0
- Data collection: none, already declared in the manifest

### Notes to reviewers

> Panoplie is built with WXT (Vite) from TypeScript and React. The source archive has every file needed for the build.
>
> Requirements: Node.js 26 (see .nvmrc) with its npm. Any operating system.
>
> 1. Unpack the source archive and open a terminal in it.
> 2. npm ci
> 3. npm run build:firefox
>
> The result is in .output/firefox-mv2 and matches the submitted package. The dependencies come from npm, with their versions fixed in package-lock.json. One comes from GitHub: shotbrush-core, our own open source engine for the screenshot and the image editor, shared with our ShotBrush extension. package-lock.json fixes its version and its checksum. Its readable source code is at <https://github.com/MartialEscudero/shotbrush-core/tree/v0.1.0>.
>
> No account is needed to test. Open any public web page, click the Panoplie icon, then choose a tool or "Full report".
>
> Permissions:
>
> - activeTab, scripting: read, mark and capture the page of the current tab, once the user opens Panoplie on it.
> - scripting with world "MAIN": one tool, "dataLayer and tags", reads the variables of the page (dataLayer, google_tag_manager, google_tag_data) every second while it is open. It only reads, and treats the answer as untrusted text. It needs Firefox 128 or later.
> - storage: settings, favorites, profiles and picked colors.
> - declarativeNetRequestWithHostAccess: two tools add session rules on the current tab. One blocks the scripts of the page with a Content-Security-Policy header, the other lets the page be shown in a frame 320 px wide.
> - webRequest: the "HTTP headers" tool shows each step of a redirect. The listeners exist during the test alone, leave out the requests of the tabs, and keep only the events of the request sent by the extension itself.
> - <all_urls> (optional): never granted at install. The tools that test links or redirects ask for the access to these sites only, and give it back at the end. Firefox also needs the access to the current site to apply the session rules. The access to all sites is only asked for two options on images and videos opened alone in a tab, off by default: their information and the edit button. They are suggested once, in the setup window shown after the install.
>
> Warnings of the validator: they come from three libraries installed from npm, not from our code.
>
> - "Unsafe assignment to innerHTML": React (react-dom) and Driver.js, the guided tour. We never use dangerouslySetInnerHTML, and the tour only shows the translated texts of the package. Nothing read in a page goes through innerHTML.
> - "The Function constructor is eval": pdfmake, which makes the PDF files. It is an old way to find the global object, Function("return this")(), kept as a fallback after globalThis. It never runs in Firefox, and the default Content Security Policy of the extension would block it.
>
> No analytics, no remote code. Requests only go to the inspected site, its resources and the addresses it links to. Those that test links are sent without cookies.
