import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { i18n, language, loadLanguage } from '@/utils/i18n';
import { applyPalette, applyTheme, palette, theme } from '@/utils/preferences';
// First, so that the class of a screen can adjust a shared button.
import 'shotbrush-core/styles/button.scss';
import { TooltipProvider } from './Tooltip';
import './base.scss';

// Shows a page of the extension opened in its own tab, in the chosen theme and language.
export function renderPage(getPage: () => ReactNode): void {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Panoplie: the #root element is missing.');
  }
  const root = createRoot(container);

  theme.getValue().then(applyTheme, (error: unknown) => {
    console.error('Panoplie: the theme could not be read.', error);
  });
  theme.watch(applyTheme);

  palette.getValue().then(applyPalette, (error: unknown) => {
    console.error('Panoplie: the color theme could not be read.', error);
  });
  palette.watch(applyPalette);

  language
    .getValue()
    .then(loadLanguage)
    .catch((error: unknown) => {
      console.error('Panoplie: the chosen language could not be loaded.', error);
      return loadLanguage('system');
    })
    .then(() => {
      document.documentElement.lang = i18n.t('lang');
      root.render(
        <StrictMode>
          <TooltipProvider delayDuration={300}>{getPage()}</TooltipProvider>
        </StrictMode>,
      );
    })
    .catch((error: unknown) => {
      console.error('Panoplie: the page could not be rendered.', error);
    });
}
