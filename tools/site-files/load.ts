import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { fetchSiteFiles, type FetchedFile } from './fetch';
import { isAllowed, parseRobots, type RobotsVerdict } from './robots';
import { listsPage, onOrigin, parseSitemap } from './sitemap';

const maxBytes = 10 * 1024 * 1024;
const maxSitemaps = 3;
const maxChildren = 20;
const robotAgents = ['Googlebot', 'Bingbot', '*'];

export interface SitemapSummary {
  file: Omit<FetchedFile, 'text'>;
  declaredUrl: string | null;
  parseError: string | null;
  kind: 'urlset' | 'sitemapindex' | null;
  count: number;
  listed: boolean;
  children: string[];
}

// What the tool and the report show: the file contents stay out, they can weigh megabytes.
export interface SiteFiles {
  robotsFile: Omit<FetchedFile, 'text'>;
  robotsParsed: boolean;
  unknownLines: number[];
  verdicts: (RobotsVerdict & { agent: string })[];
  declaredSitemaps: number;
  sitemaps: SitemapSummary[];
  otherSitemaps: string[];
}

export function isWebPage(url: string): boolean {
  return /^https?:/.test(url);
}

function summarize(
  { text, ...file }: FetchedFile,
  pageUrl: string,
  declaredUrl: string | null,
): SitemapSummary {
  const empty = {
    file,
    declaredUrl,
    parseError: null,
    kind: null,
    count: 0,
    listed: false,
    children: [],
  };
  if (file.error !== null || file.code !== 200) {
    return empty;
  }
  try {
    const sitemap = parseSitemap(text);
    const pageUrls = declaredUrl === null ? [pageUrl] : [pageUrl, onOrigin(pageUrl, declaredUrl)];
    return {
      ...empty,
      kind: sitemap.kind,
      count: sitemap.urls.length,
      listed: sitemap.kind === 'urlset' && pageUrls.some((url) => listsPage(sitemap, url)),
      children: sitemap.kind === 'sitemapindex' ? sitemap.urls.slice(0, maxChildren) : [],
    };
  } catch (error) {
    return { ...empty, parseError: errorMessage(error) };
  }
}

// The files are read by the page itself: they share its origin, so no host permission is needed.
export async function loadSiteFiles(
  tabId: number,
  pageUrl: string,
): Promise<{ files: SiteFiles; robotsText: string }> {
  const { origin } = new URL(pageUrl);
  const robotsUrl = new URL('/robots.txt', origin).href;
  const [robotsFile] = await runInTab(tabId, fetchSiteFiles, [[robotsUrl], maxBytes]);
  if (!robotsFile) {
    throw new Error('The page returned no file.');
  }
  const { text: robotsText, ...robotsInfo } = robotsFile;
  const robots =
    robotsFile.code === 200 && robotsFile.error === null
      ? parseRobots(robotsText, robotsUrl)
      : null;
  const declared = robots?.sitemaps ?? [];
  const own = declared.filter((url) => new URL(url).origin === origin);
  // A test copy of a site often keeps the robots.txt of the real one: its sitemaps have the same paths.
  const copies = new Map(
    own.length > 0
      ? []
      : declared.filter(isWebPage).map((url) => [onOrigin(url, origin), url] as const),
  );
  const toRead = (
    declared.length > 0 ? [...own, ...copies.keys()] : [new URL('/sitemap.xml', origin).href]
  ).slice(0, maxSitemaps);
  const sitemapFiles =
    toRead.length > 0 ? await runInTab(tabId, fetchSiteFiles, [toRead, maxBytes]) : [];
  return {
    robotsText,
    files: {
      robotsFile: robotsInfo,
      robotsParsed: robots !== null,
      unknownLines: robots?.unknownLines ?? [],
      verdicts: robots
        ? robotAgents.map((agent) => ({ agent, ...isAllowed(robots, agent, pageUrl) }))
        : [],
      declaredSitemaps: declared.length,
      sitemaps: sitemapFiles
        .map((file) => summarize(file, pageUrl, copies.get(file.url) ?? null))
        .filter((sitemap) => sitemap.declaredUrl === null || sitemap.kind !== null),
      otherSitemaps: declared.filter((url) => !toRead.includes(url)),
    },
  };
}
