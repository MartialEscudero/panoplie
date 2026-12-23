import type { APIRoute } from 'astro';
import extension from '../../../locales/en.json';
import { issuesUrl, repositoryUrl, stores } from '../config';
import { defaultLocale, locales, pagePath } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const { texts } = defaultLocale;
  const address = (path: string) => new URL(path, site).href;
  const tools = Object.values(extension.tools)
    .filter((tool) => typeof tool === 'object')
    .map((tool) => `- ${tool.name}: ${tool.description}`);
  const lines = [
    '# Panoplie',
    '',
    `> ${texts.home.description}`,
    '',
    texts.home.intro,
    '',
    ...Object.values(texts.facts).map((fact) => `- ${fact.title}: ${fact.text}`),
    '',
    '## Tools',
    '',
    ...tools,
    '',
    '## Pages',
    '',
    ...locales.map(
      (locale) =>
        `- [Home, ${locale.name}](${address(pagePath(locale, 'home'))}): ${locale.texts.home.heading}`,
    ),
    `- [What's new](${address(pagePath(defaultLocale, 'releases'))}): ${texts.releases.description}`,
    `- [Privacy policy](${address(pagePath(defaultLocale, 'privacy'))}): ${texts.privacy.description}`,
    '',
    '## Links',
    '',
    ...stores.flatMap((store) =>
      store.url === null ? [] : [`- [Panoplie for ${store.name}](${store.url})`],
    ),
    `- [Source code](${repositoryUrl}): Mozilla Public License 2.0`,
    `- [Issues](${issuesUrl}): report a problem or suggest a tool`,
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
