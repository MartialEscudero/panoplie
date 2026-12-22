import { analytics } from '../config';
import { preferredLanguage, savedLanguage } from './language';

const originTag = 'from';
const address = new URL(window.location.href);
const comesFromSite = document.referrer.startsWith(`${address.origin}/`);
const origin = address.searchParams.get(originTag);

function pathOf(link: HTMLLinkElement): string {
  return new URL(link.href).pathname;
}

function translatedPath(): string | undefined {
  const defaultPage = document.querySelector<HTMLLinkElement>('link[hreflang="x-default"]');
  if (!defaultPage || pathOf(defaultPage) !== address.pathname || comesFromSite) {
    return undefined;
  }
  const links = [
    ...document.querySelectorAll<HTMLLinkElement>('link[hreflang]:not([hreflang="x-default"])'),
  ];
  const saved = savedLanguage();
  const language = preferredLanguage(
    saved === null ? navigator.languages : [saved],
    links.map((link) => link.hreflang),
  );
  const link = links.find((other) => other.hreflang === language);
  return link && pathOf(link) !== address.pathname ? pathOf(link) : undefined;
}

const translation = translatedPath();

// Umami calls this before each request: a redirected visit is counted once, with the site it really comes from.
Object.assign(window, {
  [analytics.beforeSend]: (_type: string, payload: object) => {
    if (translation) {
      return null;
    }
    return origin ? { ...payload, referrer: origin } : payload;
  },
});

if (translation) {
  const target = new URL(address);
  target.pathname = translation;
  if (document.referrer) {
    target.searchParams.set(originTag, document.referrer);
  }
  window.location.replace(target);
} else {
  if (origin) {
    address.searchParams.delete(originTag);
    window.history.replaceState(window.history.state, '', address);
  }
  // Umami sends the visit just before the load event: the address can then lose its campaign tags.
  window.addEventListener('load', removeCampaignTags, { once: true });
}

function removeCampaignTags(): void {
  const tags = [...address.searchParams.keys()].filter((name) => name.startsWith('utm_'));
  if (tags.length === 0) {
    return;
  }
  tags.forEach((name) => address.searchParams.delete(name));
  // Umami replaces history.replaceState to count page changes: the original one avoids a second visit.
  History.prototype.replaceState.call(window.history, window.history.state, '', address);
}
