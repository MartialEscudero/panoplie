# Releasing a version

How a version goes from `main` to the users. Publishing is always a manual step of the maintainer: a version accepted by a store cannot be taken back, only replaced by a higher one.

## 1. Prepare

1. Release [shotbrush-core](https://github.com/MartialEscudero/shotbrush-core) first if it changed, and point `package.json` to its new tag.
2. Raise the version, in `package.json` and its lock file at once: `npm version <version> --no-git-tag-version`. The manifest, the settings screen and the package names follow it. Update the example in `.github/ISSUE_TEMPLATE/bug.yml`.
3. If a tool, a permission or a network request changed since the last version, check that these say so: `README.md`, `store/SUBMISSION.md`, `store/listing/` and the privacy policy of the website, in every language.
4. If the interface changed, run `npm run screenshots` and look at the images before keeping them.
5. If the format of the settings changed, check that its new export is in `utils/settings-exports/`. Once the version is out, this file never changes again.
6. Run `make check` and `make audit`.
7. Try the three production builds, as explained in [BROWSERS.md](BROWSERS.md#trying-a-build).

## 2. Package

`npm run zip` creates the packages in `.output/`:

| File                             | For                                        |
| -------------------------------- | ------------------------------------------ |
| `panoplie-<version>-chrome.zip`  | Chrome Web Store                           |
| `panoplie-<version>-edge.zip`    | Edge Add-ons                               |
| `panoplie-<version>-firefox.zip` | Firefox Add-ons                            |
| `panoplie-<version>-sources.zip` | Mozilla, which rebuilds the add-on from it |

What is not needed to rebuild the extension stays out of the sources: see `excludeSources` in `wxt.config.ts`.

## 3. Publish

1. Push a `v<version>` tag on the released commit. The CI runs every check again and keeps the packages for 30 days.
2. Create the GitHub release of this tag, with the Chrome, Edge and Firefox packages. The website links to it. Its notes are the changelog of the project: say what changes for the users, in plain words.
3. Add the version at the top of `releases.sections`, in every file of `website/src/i18n/`, and its link in `website/src/config.ts`. The footer of the website shows the first version of this list.
4. Send the packages to the stores, with the texts and the answers of [store/SUBMISSION.md](../store/SUBMISSION.md).

## 4. After the stores accept it

- Install the extension from each store, and open a few tools.
- For the first version of a store, give its address in two places: `utils/support-links.ts`, which turns on the rating button, and `website/src/config.ts`, which turns on its buttons on the website (`url` to install it, `reviewUrl` to rate it).

## The website

`website/` has no version: each push to `main` that changes it publishes it on GitHub Pages (`.github/workflows/website.yml`). When its privacy policy or its legal notice changes, update the date in `common.updated`, in every file of `website/src/i18n/`.
