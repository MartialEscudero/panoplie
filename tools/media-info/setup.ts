import { i18n, language, loadLanguage } from '@/utils/i18n';
import { overlayColors } from '@/utils/overlay-colors';
import { mapProvider, palette, theme } from '@/utils/preferences';
import { metadataKeys } from './media';
import { pageTextKeys, type MediaSetup } from './messages';

export async function mediaSetup(): Promise<MediaSetup> {
  const [chosenLanguage, chosenTheme, chosenPalette, provider] = await Promise.all([
    language.getValue(),
    theme.getValue(),
    palette.getValue(),
    mapProvider.getValue(),
  ]);
  await loadLanguage(chosenLanguage);
  return {
    locale: i18n.t('lang'),
    theme: chosenTheme,
    colors: overlayColors[chosenPalette],
    texts: Object.fromEntries(
      pageTextKeys.map((key) => [key, i18n.t(`mediaInfo.page.${key}`)]),
    ) as MediaSetup['texts'],
    newTab: i18n.t('common.newTab'),
    mapProvider: provider,
    mapLink: i18n.t('mediaInfo.page.map', [i18n.t(`mapProviders.${provider}`)]),
    metadataLabels: Object.fromEntries(
      metadataKeys.map((key) => [key, i18n.t(`mediaInfo.metadata.${key}`)]),
    ) as MediaSetup['metadataLabels'],
  };
}
