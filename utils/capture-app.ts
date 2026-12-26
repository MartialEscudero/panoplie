import type { App } from 'shotbrush-core/app';
import { language, loadLanguage } from './i18n';
import { mediaBadges } from './media-badges';
import { overlayColors } from './overlay-colors';
import { palette, theme } from './preferences';

// What Panoplie gives to the shared engine of the capture and of the image editor.
export const captureApp: App = {
  badges: '[data-panoplie-badge], [data-panoplie-ruler], panoplie-media-info',
  loadLanguage: async () => loadLanguage(await language.getValue()),
  readLook: async () => ({
    theme: await theme.getValue(),
    colors: overlayColors[await palette.getValue()],
  }),
  isCornerTaken: async () => (await mediaBadges.getValue()).info,
};
