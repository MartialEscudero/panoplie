export const repositoryUrl = 'https://github.com/MartialEscudero/panoplie';
export const releasesUrl = `${repositoryUrl}/releases`;
export const issuesUrl = `${repositoryUrl}/issues`;
export const authorUrl = 'https://martialescudero.com/';
export const authorFromLegalUrl = `${authorUrl}?utm_source=panoplie&utm_medium=website&utm_campaign=legal`;
export const authorFromFooterUrl = `${authorUrl}?utm_source=panoplie&utm_medium=website&utm_campaign=footer`;
export const licenseUrl = 'https://www.mozilla.org/MPL/2.0/';

export const textLinks: Record<string, string> = {
  email: 'mailto:contact@panoplie.app',
  author: authorFromLegalUrl,
  license: licenseUrl,
  source: repositoryUrl,
  core: 'https://github.com/MartialEscudero/shotbrush-core',
  'v1.1.1': `${releasesUrl}/tag/v1.1.1`,
  'v1.1.0': `${releasesUrl}/tag/v1.1.0`,
  'v1.0.0': `${releasesUrl}/tag/v1.0.0`,
  'v0.10.0': `${releasesUrl}/tag/v0.10.0`,
  'v0.9.0': `${releasesUrl}/tag/v0.9.0`,
  githubPrivacy:
    'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  cnil: 'https://www.cnil.fr/fr/plaintes',
  authorities: 'https://www.edpb.europa.eu/about-edpb/about-edpb/members_en',
};

export const shotbrushUrl =
  'https://shotbrush.panoplie.app/?utm_source=panoplie&utm_medium=website&utm_campaign=home';

export interface Store {
  name: string;
  logo: string;
  url: string | null;
  reviewUrl?: string;
}

// A store without an address is shown as "soon", with no link.
export const stores: Store[] = [
  {
    name: 'Chrome',
    logo: '/logos/chrome.svg',
    url: 'https://chromewebstore.google.com/detail/panoplie/pefialkgakcdjdbbaihoigliadlbkdgk',
    reviewUrl: 'https://chromewebstore.google.com/detail/pefialkgakcdjdbbaihoigliadlbkdgk/reviews',
  },
  {
    name: 'Firefox',
    logo: '/logos/firefox.svg',
    url: 'https://addons.mozilla.org/firefox/addon/panoplie/',
    reviewUrl: 'https://addons.mozilla.org/firefox/addon/panoplie/reviews/',
  },
  {
    name: 'Edge',
    logo: '/logos/edge.svg',
    url: 'https://microsoftedge.microsoft.com/addons/detail/panoplie/ceihonlogekanncfdcagapeggjkcljmn',
    reviewUrl:
      'https://microsoftedge.microsoft.com/addons/detail/panoplie/ceihonlogekanncfdcagapeggjkcljmn',
  },
];

export const analytics = {
  script: 'https://stats.lab.martialescudero.com/script.js',
  websiteId: 'bef4648e-a69a-428e-a0e8-3e3d563de49e',
  domains: 'panoplie.app,www.panoplie.app',
  beforeSend: 'panoplieBeforeSend',
};
