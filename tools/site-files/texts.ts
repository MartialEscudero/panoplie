import { i18n } from '@/utils/i18n';
import type { SiteFiles, SitemapSummary } from './load';
import type { RobotsRule } from './robots';

export interface SiteFilesLine {
  status: 'pass' | 'warn' | 'fail';
  text: string;
}

function fileProblem(file: { code: number | null; error: string | null }): string {
  return file.error !== null
    ? i18n.t('siteFiles.fetchError', [file.error])
    : i18n.t('siteFiles.httpCode', [String(file.code)]);
}

export function ruleText(rule: RobotsRule): string {
  return `${rule.allow ? 'Allow' : 'Disallow'}: ${rule.path}`;
}

export function robotName(agent: string): string {
  return agent === '*' ? i18n.t('siteFiles.robots.anyRobot') : agent;
}

// RFC 9309: any 4xx answer means there is no rule, so every robot may crawl.
function isMissing(code: number | null): boolean {
  return code !== null && code >= 400 && code < 500;
}

// The headline of the tool: whether the robots may crawl this page at all.
export function robotsVerdict(files: SiteFiles): SiteFilesLine & { detail: string | null } {
  if (!files.robotsParsed) {
    return isMissing(files.robotsFile.code)
      ? { status: 'pass', text: i18n.t('siteFiles.verdict.missing'), detail: null }
      : {
          status: 'fail',
          text: i18n.t('siteFiles.verdict.unreadable'),
          detail: fileProblem(files.robotsFile),
        };
  }
  const blocked = files.verdicts.filter((verdict) => !verdict.allowed);
  const [first] = blocked;
  if (!first) {
    return { status: 'pass', text: i18n.t('siteFiles.verdict.allowed'), detail: null };
  }
  return {
    status: 'fail',
    text: i18n.t('siteFiles.verdict.blocked', [
      blocked.map((verdict) => robotName(verdict.agent)).join(', '),
    ]),
    detail: first.rule ? ruleText(first.rule) : null,
  };
}

export function robotsLines(files: SiteFiles): SiteFilesLine[] {
  const { robotsFile } = files;
  if (!files.robotsParsed) {
    return isMissing(robotsFile.code)
      ? [{ status: 'warn', text: i18n.t('siteFiles.robots.missing') }]
      : [{ status: 'fail', text: fileProblem(robotsFile) }];
  }
  const lines: SiteFilesLine[] = [];
  if (robotsFile.type.includes('html')) {
    lines.push({ status: 'warn', text: i18n.t('siteFiles.robots.html') });
  }
  for (const verdict of files.verdicts) {
    const label = robotName(verdict.agent);
    lines.push({
      status: verdict.allowed ? 'pass' : 'fail',
      text: verdict.rule
        ? i18n.t(verdict.allowed ? 'siteFiles.robots.allowedBy' : 'siteFiles.robots.blockedBy', [
            label,
            ruleText(verdict.rule),
          ])
        : i18n.t('siteFiles.robots.allowed', [label]),
    });
  }
  if (files.unknownLines.length > 0) {
    lines.push({
      status: 'warn',
      text: i18n.t('siteFiles.robots.unknownLines', [files.unknownLines.join(', ')]),
    });
  }
  return lines;
}

export function sitemapsNote(files: SiteFiles): string {
  return files.declaredSitemaps > 0
    ? i18n.t('siteFiles.sitemaps.declared', [String(files.declaredSitemaps)])
    : i18n.t('siteFiles.sitemaps.guessed');
}

export function sitemapLines(sitemap: SitemapSummary): SiteFilesLine[] {
  if (sitemap.parseError !== null) {
    return [{ status: 'fail', text: i18n.t('siteFiles.sitemaps.invalid', [sitemap.parseError]) }];
  }
  if (sitemap.kind === null) {
    return [
      {
        status: 'fail',
        text:
          sitemap.file.code === 404
            ? i18n.t('siteFiles.sitemaps.missing')
            : fileProblem(sitemap.file),
      },
    ];
  }
  const elsewhere: SiteFilesLine[] =
    sitemap.declaredUrl === null
      ? []
      : [{ status: 'warn', text: i18n.t('siteFiles.sitemaps.copy', [sitemap.declaredUrl]) }];
  if (sitemap.kind === 'sitemapindex') {
    return [
      { status: 'pass', text: i18n.t('siteFiles.sitemaps.index', [String(sitemap.count)]) },
      ...elsewhere,
    ];
  }
  return [
    { status: 'pass', text: i18n.t('siteFiles.sitemaps.urls', [String(sitemap.count)]) },
    sitemap.listed
      ? { status: 'pass', text: i18n.t('siteFiles.sitemaps.listed') }
      : { status: 'warn', text: i18n.t('siteFiles.sitemaps.notListed') },
    ...elsewhere,
  ];
}
