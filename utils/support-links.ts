// The store listings do not exist yet: without an address, the rating buttons stay disabled.
const storeReviewUrls: Record<string, string | null> = {
  chrome: null,
  edge: null,
  firefox: null,
};

export const issueReportUrl = 'https://github.com/MartialEscudero/panoplie/issues';

export const websiteUrl = 'https://panoplie.app';

export const websiteFromLogoUrl = `${websiteUrl}/?utm_source=panoplie&utm_medium=extension&utm_campaign=logo`;

export const websiteFromAboutUrl = `${websiteUrl}/?utm_source=panoplie&utm_medium=extension&utm_campaign=about`;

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
