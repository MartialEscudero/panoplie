import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';

export type Texts = typeof en;
export type PageName = 'home' | 'releases' | 'privacy' | 'legal';

export interface Locale {
  lang: string;
  name: string;
  openGraph: string;
  path: string;
  slugs: Record<Exclude<PageName, 'home'>, string>;
  texts: Texts;
}

export const defaultLocale: Locale = {
  lang: 'en',
  name: 'English',
  openGraph: 'en_US',
  path: '',
  slugs: { releases: 'releases', privacy: 'privacy', legal: 'legal-notice' },
  texts: en,
};

export const locales: Locale[] = [
  defaultLocale,
  {
    lang: 'fr',
    name: 'Français',
    openGraph: 'fr_FR',
    path: 'fr',
    slugs: { releases: 'nouveautes', privacy: 'confidentialite', legal: 'mentions-legales' },
    texts: fr,
  },
  {
    lang: 'es',
    name: 'Español',
    openGraph: 'es_ES',
    path: 'es',
    slugs: { releases: 'novedades', privacy: 'privacidad', legal: 'aviso-legal' },
    texts: es,
  },
  {
    lang: 'de',
    name: 'Deutsch',
    openGraph: 'de_DE',
    path: 'de',
    slugs: { releases: 'neuerungen', privacy: 'datenschutz', legal: 'impressum' },
    texts: de,
  },
];

export const pageNames: PageName[] = ['home', 'releases', 'privacy', 'legal'];

export function pagePath(locale: Locale, page: PageName): string {
  const parts = [locale.path, page === 'home' ? '' : locale.slugs[page]].filter(Boolean);
  return parts.length === 0 ? '/' : `/${parts.join('/')}/`;
}
