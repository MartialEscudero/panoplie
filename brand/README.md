# Panoplie brand

The logo in every version. The SVG files are the sources: use them whenever you can, and the PNG files, in the `png/` folders, when a tool refuses SVG.

## Which file to use

| You need                                                                | File                                            |
| ----------------------------------------------------------------------- | ----------------------------------------------- |
| The icon of the extension, with a margin (128 px and more)              | `icon/panoplie-icon.svg`                        |
| The icon without a margin, next to a text                               | `icon/panoplie-icon-full.svg`                   |
| The icon at 16, 32, 48 or 96 px, such as a favicon                      | `icon/panoplie-icon-small.svg`                  |
| A square that the platform crops itself: profile picture, iOS           | `icon/panoplie-icon-square.svg`                 |
| The P alone                                                             | `symbol/panoplie-symbol-*.svg`                  |
| The logo with the name, on one line                                     | `logo/panoplie-logo-*.svg`                      |
| The logo with the name below                                            | `logo/panoplie-logo-stacked-*.svg`              |
| The logo 24 px high, or 48 px with the `-2x` file                       | `logo/panoplie-logo-small-*.svg`                |
| The logo with the name below, 76 px wide, or 152 px with the `-2x` file | `logo/panoplie-logo-stacked-small-*.svg`        |
| An animated loader                                                      | `loader/panoplie-loader.svg`                    |
| An animated loader without the dark square                              | `loader/panoplie-loader-on-*.svg`               |
| An animated loader where SVG is refused, with or without alpha          | `loader/panoplie-loader.webp`, `*-on-white.gif` |

The symbol and the logo come in four looks:

- `on-light`: in color, on a light background.
- `on-dark`: in color, on a dark background.
- `black` and `white`: in one color, for printing, engraving or a background that clashes with the wood.

The SVG loaders stand still for people who ask their system for less motion. The WebP and GIF ones cannot: prefer the SVG.

## Colors

| Name  | Value     | Used for                                    |
| ----- | --------- | ------------------------------------------- |
| Ink   | `#1F2430` | The square, the name and the stem, on light |
| Paper | `#F4F1EA` | The stem in the square, the name on dark    |
| Wood  | `#B7793F` | The bowl of the P                           |

## Rules

- Keep an empty space around the logo, at least as wide as the stem of the P.
- Below 24 px, use `icon/panoplie-icon-small.svg`, drawn on a 16 px grid.
- Below 60 px high, use the `small` logos, and only at their own size: their lines fall on whole pixels, which keeps the name sharp. For a 24 px logo, give the `-2x` file to the screens with twice the pixels (`srcset`).
- Do not change the colors, stretch the logo, turn it or add an effect to it.
- The name is drawn as shapes: no font to install. Do not type it again in another font.

## Changing the logo

The extension draws its logo and its loader from `utils/logo.ts`, its full logo from `logo/`, and its icons are in `public/icon/`. The website has its own copies in `website/public/`: `icon.svg`, `icon-96.png`, `apple-touch-icon.png`, `logos/panoplie.svg`, `images/` and `og/`. Update them together.
