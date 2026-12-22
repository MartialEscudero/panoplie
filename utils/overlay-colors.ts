import type { Palette } from './palettes';

// The palettes of base.scss, for the parts Panoplie draws inside the inspected page.
export const overlayColors: Record<Palette, { light: string; dark: string }> = {
  ardoise: {
    light:
      '--text: #0f172a; --background: #f4f6f9; --hover: #e8ecf2; --muted: #434d5e; --border: #d5dbe5; --accent: #1945ad; --error: #951518; --error-surface: #fde8e8; --ring: #9dbcff; color-scheme: light;',
    dark: '--text: #eef2f7; --background: #0f141c; --hover: #212938; --muted: #b6bfcd; --border: #2f3949; --accent: #9dbcff; --error: #ffb5b5; --error-surface: #3b1d20; --ring: #1945ad; color-scheme: dark;',
  },
  atelier: {
    light:
      '--text: #161a22; --background: #f5f2ec; --hover: #ebe6dc; --muted: #454a55; --border: #d9d2c4; --accent: #6e3f16; --error: #8f1a1a; --error-surface: #fbe9e7; --ring: #e6b882; color-scheme: light;',
    dark: '--text: #f1eee7; --background: #14161c; --hover: #262a35; --muted: #bfc2ca; --border: #353a47; --accent: #e6b882; --error: #ffb4ab; --error-surface: #3d1f1c; --ring: #6e3f16; color-scheme: dark;',
  },
  contrast: {
    light:
      '--text: #000000; --background: #f0f0f0; --hover: #e3e3e3; --muted: #3a3a3a; --border: #767676; --accent: #004a41; --error: #8c0000; --error-surface: #ffe6e6; --ring: #5eead4; color-scheme: light;',
    dark: '--text: #ffffff; --background: #000000; --hover: #1f1f1f; --muted: #d0d0d0; --border: #8a8a8a; --accent: #5eead4; --error: #ffa3a3; --error-surface: #330d0d; --ring: #004a41; color-scheme: dark;',
  },
};
