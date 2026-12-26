// A store without an address (null) has its rating button disabled.
const storeReviewUrls: Record<string, string | null> = {
  chrome: 'https://chromewebstore.google.com/detail/pefialkgakcdjdbbaihoigliadlbkdgk/reviews',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/ceihonlogekanncfdcagapeggjkcljmn',
  firefox: 'https://addons.mozilla.org/firefox/addon/panoplie@panoplie.app/reviews/',
};

export const issueReportUrl = 'https://github.com/MartialEscudero/panoplie/issues';

export const websiteUrl = 'https://panoplie.app';

export const websiteFromLogoUrl = `${websiteUrl}/?utm_source=panoplie&utm_medium=extension&utm_campaign=logo`;

export const websiteFromAboutUrl = `${websiteUrl}/?utm_source=panoplie&utm_medium=extension&utm_campaign=about`;

export const shotbrushUrl =
  'https://shotbrush.panoplie.app/?utm_source=panoplie&utm_medium=extension&utm_campaign=about';

export const shotbrushFromEditorUrl =
  'https://shotbrush.panoplie.app/?utm_source=panoplie&utm_medium=extension&utm_campaign=editor';

export const authorUrl =
  'https://martialescudero.com/?utm_source=panoplie&utm_medium=extension&utm_campaign=about';

export const contributeUrl = 'https://github.com/MartialEscudero/panoplie#contributing';

export function storeReviewUrl(browserName: string): string | null {
  const url = storeReviewUrls[browserName];
  if (url === undefined) {
    throw new Error(`Panoplie: no store review address for the "${browserName}" build.`);
  }
  return url;
}
