import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { browser } from 'wxt/browser';
import type { Surface } from '@/utils/display-mode';
import { i18n, language, loadLanguage, type Language } from '@/utils/i18n';
import { applyPalette, applyTheme, palette, theme } from '@/utils/preferences';
import { needsSiteAccess, panelPort } from '@/utils/site-access';
// First, so that the class of a screen can adjust a shared button.
import 'shotbrush-core/styles/button.scss';
import { App } from './App';
import { TooltipProvider } from './Tooltip';
import './base.scss';

export function renderApp(surface: Surface): void {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Panoplie: the #root element is missing.');
  }
  const root = createRoot(container);
  if (needsSiteAccess) {
    browser.runtime.connect({ name: panelPort });
  }
  // A popup or a side panel stays in the same window for its whole life: it is read once.
  const windowId = browser.windows.getCurrent().then((current) => {
    if (current.id === undefined) {
      throw new Error('The current window has no id.');
    }
    return current.id;
  });

  // A new language remounts the app, so every text is read again.
  function render(value: Language, openSettings: boolean): void {
    const loading = loadLanguage(value).catch((error: unknown) => {
      console.error('Panoplie: the chosen language could not be loaded.', error);
      return loadLanguage('system');
    });
    Promise.all([windowId, loading])
      .then(([id]) => {
        document.documentElement.lang = i18n.t('lang');
        root.render(
          <StrictMode>
            <TooltipProvider delayDuration={300}>
              <App key={value} surface={surface} windowId={id} openSettings={openSettings} />
            </TooltipProvider>
          </StrictMode>,
        );
      })
      .catch((error: unknown) => {
        console.error('Panoplie: the app could not be rendered.', error);
      });
  }

  theme.getValue().then(applyTheme, (error: unknown) => {
    console.error('Panoplie: the theme could not be read.', error);
  });
  theme.watch(applyTheme);

  palette.getValue().then(applyPalette, (error: unknown) => {
    console.error('Panoplie: the color theme could not be read.', error);
  });
  palette.watch(applyPalette);

  language.getValue().then(
    (value) => render(value, false),
    (error: unknown) => {
      console.error('Panoplie: the language setting could not be read.', error);
      render('system', false);
    },
  );
  language.watch((value) => render(value, true));
}
