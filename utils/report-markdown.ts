import { browser } from 'wxt/browser';
import { headingName, issueText, pageIssueText } from '@/tools/heading-map/texts';
import { findingText as seoFindingText, otherFindings, seoValue } from '@/tools/seo/texts';
import { findingText as shareFindingText } from '@/tools/share-preview/texts';
import { i18n } from './i18n';
import { codeBlock, escapeMarkdown, markdownTable, withDepths } from './markdown';
import type { Report } from './report';
import { auditSections, lineText, type AuditSection } from './report-audits';
import { formatDate, imageRows, labelled } from './report-texts';
import { websiteUrl } from './support-links';

type Status = 'pass' | 'warn' | 'fail';

function item(status: Status | null, text: string): string {
  if (status === null) {
    return `- ${escapeMarkdown(text)}`;
  }
  return `- ${labelled(`**${i18n.t(`seo.status.${status}`)}**`, escapeMarkdown(text))}`;
}

function seoPart(seo: NonNullable<Report['seo']>): string[] {
  const lines = [`## ${i18n.t('tools.seo.name')}`];
  for (const check of seo.checks) {
    lines.push(
      '',
      `### ${labelled(i18n.t(`seo.checks.${check.id}`), i18n.t(`seo.status.${check.status}`))}`,
      '',
    );
    const value = seoValue(check, seo.raw);
    if (value) {
      lines.push(...value.split('\n').map((line) => `> ${escapeMarkdown(line)}`), '');
    }
    lines.push(
      ...otherFindings(check).map((finding) => item(finding.status, seoFindingText(finding))),
    );
    if (check.id === 'hreflang' && seo.raw.hreflangs.length > 0) {
      lines.push(
        '',
        markdownTable(
          [i18n.t('seo.hreflangLang'), i18n.t('seo.hreflangUrl')],
          seo.raw.hreflangs.map((link) => [link.lang, link.href]),
        ),
      );
    }
  }
  return lines;
}

function headingPart(report: NonNullable<Report['headingMap']>): string[] {
  const lines = [`## ${i18n.t('tools.headingMap.name')}`, ''];
  lines.push(...report.pageIssues.map((issue) => item('warn', pageIssueText(issue))));
  if (report.headings.length === 0) {
    lines.push(escapeMarkdown(i18n.t('headingMap.none')));
    return lines;
  }
  if (report.pageIssues.length > 0) {
    lines.push('');
  }
  withDepths(report.headings, (heading) => heading.level).forEach(({ item: heading, depth }) => {
    const issues = heading.issues.map(issueText).join(' ; ');
    lines.push(
      `${'  '.repeat(depth)}- **h${heading.level}** ${escapeMarkdown(headingName(heading))}${
        issues ? ` _(${escapeMarkdown(issues)})_` : ''
      }`,
    );
  });
  return lines;
}

function jsonLdPart(blocks: NonNullable<Report['jsonLd']>): string[] {
  const lines = [`## ${i18n.t('tools.jsonLd.name')}`];
  if (blocks.length === 0) {
    lines.push('', escapeMarkdown(i18n.t('jsonLd.none')));
  }
  blocks.forEach((block, index) => {
    lines.push('', `### ${i18n.t('jsonLd.block', [String(index + 1)])}`, '');
    if (block.error !== null) {
      lines.push(item('fail', i18n.t('jsonLd.invalid', [block.error])), '');
    } else if (block.types.length > 0) {
      lines.push(
        labelled(`**${i18n.t('report.types')}**`, escapeMarkdown(block.types.join(', '))),
        '',
      );
    }
    lines.push(codeBlock(block.text, 'json'));
  });
  return lines;
}

function sharePart(share: NonNullable<Report['sharePreview']>, locale: string): string[] {
  const lines = [
    `## ${i18n.t('tools.sharePreview.name')}`,
    '',
    `### ${i18n.t('sharePreview.checks')}`,
    '',
  ];
  lines.push(...share.findings.map((finding) => item(finding.status, shareFindingText(finding))));
  lines.push('', `### ${i18n.t('sharePreview.image.title')}`, '');
  const rows = imageRows(share, locale);
  lines.push(
    ...(rows.length === 0
      ? [escapeMarkdown(i18n.t('sharePreview.image.none'))]
      : rows.map(([label, value]) => `- ${labelled(`**${label}**`, escapeMarkdown(value))}`)),
  );
  lines.push('', `### ${i18n.t('sharePreview.tags.title')}`, '');
  lines.push(
    share.raw.tags.length === 0
      ? escapeMarkdown(i18n.t('sharePreview.tags.none'))
      : markdownTable(
          [i18n.t('sharePreview.tags.key'), i18n.t('sharePreview.tags.value')],
          share.raw.tags.map((tag) => [tag.key, tag.value]),
        ),
  );
  return lines;
}

function auditPart(section: AuditSection): string[] {
  const lines = [`## ${section.title}`];
  for (const block of section.blocks) {
    if (block.title) {
      lines.push('', `### ${escapeMarkdown(block.title)}`);
    }
    lines.push('', ...block.lines.map((line) => item(line.status, lineText(line))));
  }
  return lines;
}

export function reportMarkdown(report: Report): string {
  const parts: string[][] = [
    [
      `# ${i18n.t('report.pageTitle')}`,
      '',
      `- ${labelled(`**${i18n.t('report.page')}**`, escapeMarkdown(report.url))}`,
      `- ${labelled(`**${i18n.t('report.pageName')}**`, escapeMarkdown(report.title || i18n.t('report.untitled')))}`,
      `- ${labelled(`**${i18n.t('report.date')}**`, formatDate(report))}`,
    ],
  ];
  if (report.seo) {
    parts.push(seoPart(report.seo));
  }
  if (report.headingMap) {
    parts.push(headingPart(report.headingMap));
  }
  if (report.jsonLd) {
    parts.push(jsonLdPart(report.jsonLd));
  }
  if (report.sharePreview) {
    parts.push(sharePart(report.sharePreview, report.locale));
  }
  parts.push(...auditSections(report).map(auditPart));
  parts.push([
    '---',
    '',
    `_[${escapeMarkdown(i18n.t('report.footer', [browser.runtime.getManifest().version]))}](${websiteUrl})_`,
  ]);
  return `${parts.map((lines) => lines.join('\n')).join('\n\n')}\n`;
}
