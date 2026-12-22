import type { LucideIcon } from 'lucide-react';
import pdfMake from 'pdfmake';
import mediumFont from 'pdfmake/build/fonts/Roboto/Roboto-Medium.ttf?url';
import regularFont from 'pdfmake/build/fonts/Roboto/Roboto-Regular.ttf?url';
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { browser } from 'wxt/browser';
import { headingName, issueText, pageIssueText } from '@/tools/heading-map/texts';
import { findingText as seoFindingText, otherFindings, seoValue } from '@/tools/seo/texts';
import { fontCharacters, missingCharacters } from '@/utils/font-characters';
import { i18n } from '@/utils/i18n';
import fullLogo from '@/brand/logo/panoplie-logo-on-light.svg?raw';
import { withDepths } from '@/utils/markdown';
import type { Report } from '@/utils/report';
import { auditSections, lineText, type AuditLine, type AuditSection } from '@/utils/report-audits';
import {
  countStatuses,
  priorityParts,
  problemsFirst,
  reportParts,
  shareLines,
  statuses,
  type Counts,
  type ReportPart,
  type Status,
} from '@/utils/report-parts';
import type { ReportSection } from '@/utils/report-sections';
import { formatDate, imageRows } from '@/utils/report-texts';
import { websiteUrl } from '@/utils/support-links';
import { findTool, toolGroups, type ToolGroup } from '@/utils/tools';
import { statusIcons } from './Icon';

type Content = Record<string, unknown>;

// A title stays on the page of what follows it.
interface Block {
  isTitle: boolean;
  content: Content;
}

// Paper is white whatever the theme: these are the light colors of the default palette.
const colors = {
  text: '#161a22',
  muted: '#454a55',
  border: '#d9d2c4',
  accent: '#6e3f16',
  accentSurface: '#f5e9da',
  neutralSurface: '#ebe6dc',
};
const statusColors: Record<Status, string> = { fail: '#8f1a1a', warn: '#6b4100', pass: '#1b5428' };
const toneColors: Record<ToolGroup, { color: string; surface: string }> = {
  seo: { color: '#6e3f16', surface: '#f5e9da' },
  accessibility: { color: '#18533f', surface: '#e0f0e8' },
  development: { color: '#2b3a6b', surface: '#e5e9f5' },
  visual: { color: '#6b2a66', surface: '#f4e6f2' },
};

const pageWidth = 595;
const margin = 48;
const width = pageWidth - 2 * margin;
const problemLength = 180;
const headerLength = 90;
const totalsBorder = 0.75;
const totalsPadding = 11;

function iconSvg(icon: LucideIcon, color: string): string {
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(icon, { color, strokeWidth: 1.75 })));
  const svg = host.innerHTML;
  root.unmount();
  return svg;
}

function toolTile(id: ReportSection, size: number): Content {
  const { icon, group } = findTool(id);
  const { color, surface } = toneColors[group];
  const glyph = iconSvg(icon, color).replace('<svg', '<svg x="10" y="10"');
  return {
    svg: `<svg viewBox="0 0 44 44"><rect width="44" height="44" rx="11" fill="${surface}"/>${glyph}</svg>`,
    width: size,
  };
}

function statusIcon(status: Status, size = 11): Content {
  return { svg: iconSvg(statusIcons[status], statusColors[status]), width: size };
}

function title(content: Content): Block {
  return { isTitle: true, content };
}

function body(content: Content): Block {
  return { isTitle: false, content };
}

function subtitle(text: string): Block {
  return title({ text, bold: true, fontSize: 11, margin: [0, 10, 0, 4] });
}

function note(text: string): Block {
  return body({ text, color: colors.muted, margin: [0, 2, 0, 6] });
}

// Fixed widths: with a free column, a long address would push the table out of the page.
function row(cells: Content[], widths: number[]): Block {
  return body({ table: { widths, body: [cells], dontBreakRows: true }, layout: 'row' });
}

function rows(cells: Content[][], widths: number[]): Block {
  return body({ table: { widths, body: cells, dontBreakRows: true }, layout: 'row' });
}

function valueBox(text: string, boxWidth: number): Content {
  return {
    table: { widths: [boxWidth - 20], body: [[{ text, bold: true, fontSize: 11 }]] },
    layout: 'value',
    margin: [0, 0, 0, 4],
  };
}

function countContent(status: Status, value: number): Content {
  return {
    columns: [
      statusIcon(status),
      { text: String(value), bold: true, width: 'auto', margin: [0, -1, 0, 0] },
    ],
    columnGap: 3,
    width: 'auto',
  };
}

// What is fine is only worth a mark when there is nothing to fix, as in the report.
function countsContent(counts: Counts): Content {
  const toFix = statuses.filter((status) => status !== 'pass' && counts[status] > 0);
  const shown = toFix.length > 0 ? toFix : statuses.filter((status) => counts[status] > 0);
  return {
    columns: [
      { text: '', width: '*' },
      ...shown.map((status) => countContent(status, counts[status])),
    ],
    columnGap: 6,
  };
}

function lineBlocks(lines: AuditLine[]): Block[] {
  return problemsFirst(lines).flatMap((line) => {
    if (line.status === null) {
      return [];
    }
    const sampleWidth = line.colors ? 34 : 0;
    const cells: Content[] = [
      { ...statusIcon(line.status), margin: [0, 1, 0, 0] },
      {
        stack:
          line.label === undefined
            ? [{ text: line.text }]
            : [
                { text: line.label, bold: true },
                { text: line.text, color: colors.muted, margin: [0, 1, 0, 0] },
              ],
      },
    ];
    if (line.colors) {
      cells.push({
        table: {
          widths: [sampleWidth - 12],
          body: [
            [
              {
                text: 'Aa',
                bold: true,
                alignment: 'center',
                color: line.colors.foreground,
                fillColor: line.colors.background,
              },
            ],
          ],
        },
        layout: 'sample',
      });
    }
    return [row(cells, [18, width - 18 - sampleWidth, ...(line.colors ? [sampleWidth] : [])])];
  });
}

function factBlocks(facts: [string, string][]): Block[] {
  const labelWidth = 170;
  return facts.map(([label, value]) =>
    row(
      [
        { text: label, color: colors.muted },
        { text: value, bold: true },
      ],
      [labelWidth, width - labelWidth],
    ),
  );
}

function auditLineBlocks(lines: AuditLine[]): Block[] {
  const facts = lines.filter((line) => line.status === null);
  return [
    ...lineBlocks(lines),
    ...factBlocks(
      facts.flatMap((line): [string, string][] =>
        line.label === undefined ? [] : [[line.label, line.text]],
      ),
    ),
    ...facts.filter((line) => line.label === undefined).map((line) => note(line.text)),
  ];
}

function auditBlocks(section: AuditSection): Block[] {
  const [single, ...others] = section.blocks;
  if (single && others.length === 0) {
    const summary = single.title
      ? [title({ text: single.title, color: colors.muted, margin: [0, 0, 0, 4] })]
      : [];
    return [...summary, ...auditLineBlocks(single.lines)];
  }
  return section.blocks.flatMap((block) => [
    ...(block.title ? [subtitle(block.title)] : []),
    ...auditLineBlocks(block.lines),
  ]);
}

function seoBlocks(seo: NonNullable<Report['seo']>): Block[] {
  const nameWidth = 116;
  const valueWidth = width - nameWidth;
  return seo.checks.map((check) => {
    const value = seoValue(check, seo.raw);
    const links = check.id === 'hreflang' ? seo.raw.hreflangs : [];
    return row(
      [
        {
          stack: [
            { text: i18n.t(`seo.checks.${check.id}`), bold: true, margin: [0, 4, 0, 2] },
            {
              columns: [
                statusIcon(check.status, 10),
                { text: i18n.t(`seo.status.${check.status}`), color: colors.muted, fontSize: 9 },
              ],
              columnGap: 4,
            },
          ],
        },
        {
          stack: [
            ...(value ? [valueBox(value, valueWidth)] : []),
            ...(links.length > 0
              ? [
                  rows(
                    links.map((link) => [{ text: link.lang, bold: true }, { text: link.href }]),
                    [60, valueWidth - 60],
                  ).content,
                ]
              : []),
            ...otherFindings(check).map((finding) => ({
              text: seoFindingText(finding),
              color: colors.muted,
              margin: [0, 2, 0, 2],
            })),
          ],
        },
      ],
      [nameWidth, valueWidth],
    );
  });
}

function headingBlocks(report: NonNullable<Report['headingMap']>): Block[] {
  const levelWidth = 26;
  return [
    ...lineBlocks(
      report.pageIssues.map((issue) => ({ status: 'warn', text: pageIssueText(issue) })),
    ),
    ...(report.headings.length === 0 ? [note(i18n.t('headingMap.none'))] : []),
    ...withDepths(report.headings, (heading) => heading.level).map(({ item: heading, depth }) =>
      body({
        columns: [
          {
            table: {
              widths: [levelWidth - 8],
              body: [
                [
                  {
                    text: `h${heading.level}`,
                    bold: true,
                    fontSize: 8,
                    alignment: 'center',
                    fillColor: colors.neutralSurface,
                  },
                ],
              ],
            },
            layout: 'sample',
            width: levelWidth,
          },
          {
            stack: [
              { text: headingName(heading) },
              ...heading.issues.map((issue) => ({
                columns: [
                  statusIcon('warn', 10),
                  { text: issueText(issue), color: colors.muted, fontSize: 9 },
                ],
                columnGap: 4,
                margin: [0, 1, 0, 0],
              })),
            ],
          },
        ],
        columnGap: 6,
        margin: [depth * 16, 3, 0, 3],
        unbreakable: true,
      }),
    ),
  ];
}

function codeBlock(text: string): Block {
  return body({
    table: {
      widths: [width - 20],
      body: [[{ text, fontSize: 8, color: colors.muted, preserveLeadingSpaces: true }]],
    },
    layout: 'code',
    margin: [0, 2, 0, 6],
  });
}

function jsonLdBlocks(blocks: NonNullable<Report['jsonLd']>): Block[] {
  if (blocks.length === 0) {
    return [note(i18n.t('jsonLd.none'))];
  }
  return blocks.flatMap((block, index) => [
    subtitle(i18n.t('jsonLd.block', [String(index + 1)])),
    ...(block.error !== null
      ? lineBlocks([{ status: 'fail', text: i18n.t('jsonLd.invalid', [block.error]) }])
      : block.types.length > 0
        ? [body(valueBox(block.types.join(', '), width))]
        : []),
    codeBlock(block.text),
  ]);
}

function shareBlocks(share: NonNullable<Report['sharePreview']>, locale: string): Block[] {
  const facts = imageRows(share, locale);
  const { tags } = share.raw;
  return [
    subtitle(i18n.t('sharePreview.checks')),
    ...lineBlocks(shareLines(share)),
    subtitle(i18n.t('sharePreview.image.title')),
    ...(facts.length === 0 ? [note(i18n.t('sharePreview.image.none'))] : factBlocks(facts)),
    subtitle(i18n.t('sharePreview.tags.title')),
    ...(tags.length === 0
      ? [note(i18n.t('sharePreview.tags.none'))]
      : factBlocks(tags.map((tag) => [tag.key, tag.value]))),
  ];
}

function partBlocks(id: ReportSection, report: Report): Block[] {
  const { seo, jsonLd, sharePreview, headingMap } = report;
  if (id === 'seo' && seo) {
    return seoBlocks(seo);
  }
  if (id === 'jsonLd' && jsonLd) {
    return jsonLdBlocks(jsonLd);
  }
  if (id === 'sharePreview' && sharePreview) {
    return shareBlocks(sharePreview, report.locale);
  }
  if (id === 'headingMap' && headingMap) {
    return headingBlocks(headingMap);
  }
  const section = auditSections(report).find((candidate) => candidate.id === id);
  return section ? auditBlocks(section) : [];
}

function partTitle(part: ReportPart): Block {
  const countsWidth = 90;
  return title({
    table: {
      widths: [36, width - 36 - countsWidth, countsWidth],
      body: [
        [
          toolTile(part.id, 26),
          {
            text: i18n.t(`tools.${part.id}.name`),
            id: part.id,
            outline: true,
            bold: true,
            fontSize: 16,
            margin: [0, 3, 0, 0],
          },
          { ...countsContent(part.counts), margin: [0, 7, 0, 0] },
        ],
      ],
    },
    layout: 'section',
    margin: [0, 22, 0, 6],
  });
}

function withTitles(blocks: Block[]): Content[] {
  const contents: Content[] = [];
  let titles: Content[] = [];
  for (const { isTitle, content } of blocks) {
    if (isTitle) {
      titles.push(content);
    } else if (titles.length > 0) {
      contents.push({ stack: [...titles, content], unbreakable: true });
      titles = [];
    } else {
      contents.push(content);
    }
  }
  return [...contents, ...titles];
}

function cover(report: Report): Content[] {
  const isWeb = /^https?:/.test(report.url);
  return [
    {
      columns: [
        { svg: fullLogo, width: 76 },
        { text: i18n.t('report.title'), color: colors.muted, bold: true, margin: [0, 3, 0, 0] },
      ],
      columnGap: 9,
    },
    {
      text: report.title || i18n.t('report.untitled'),
      bold: true,
      fontSize: 24,
      margin: [0, 14, 0, 6],
    },
    { text: report.url, color: colors.accent, ...(isWeb && { link: report.url }) },
    { text: formatDate(report), color: colors.muted, margin: [0, 2, 0, 16] },
  ];
}

function totalsContent(parts: ReportPart[]): Content {
  const totals = countStatuses(parts.flatMap((part) => part.lines));
  const cellWidth = (width - 4 * totalsBorder) / statuses.length - 2 * totalsPadding;
  return {
    table: {
      widths: statuses.map(() => cellWidth),
      body: [
        statuses.map((status) => ({
          stack: [
            { text: String(totals[status]), bold: true, fontSize: 22, color: statusColors[status] },
            { text: i18n.t(`report.totals.${status}`), color: colors.muted },
          ],
        })),
      ],
    },
    layout: 'totals',
  };
}

function shortened(text: string, length: number): string {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

function priorityBlocks(parts: ReportPart[]): Block[] {
  const priorities = priorityParts(parts);
  const heading = title({
    text: i18n.t('report.priorities'),
    bold: true,
    fontSize: 14,
    margin: [0, 20, 0, 4],
  });
  if (priorities.length === 0) {
    return [heading, ...lineBlocks([{ status: 'pass', text: i18n.t('report.noProblem') }])];
  }
  return [
    heading,
    ...priorities.map((part) => {
      const first = part.lines.find((line) => line.status === 'fail');
      return row(
        [
          toolTile(part.id, 24),
          {
            stack: [
              {
                text: i18n.t(`tools.${part.id}.name`),
                bold: true,
                linkToDestination: part.id,
              },
              ...(first
                ? [{ text: shortened(lineText(first), problemLength), color: colors.muted }]
                : []),
            ],
          },
          {
            columns: [{ text: '', width: '*' }, countContent('fail', part.counts.fail)],
            margin: [0, 6, 0, 0],
          },
        ],
        [34, width - 34 - 34, 34],
      );
    }),
  ];
}

function contentsBlock(parts: ReportPart[]): Block {
  const blocks = [
    title({
      text: i18n.t('report.contents'),
      bold: true,
      fontSize: 14,
      margin: [0, 20, 0, 2],
    }),
    ...toolGroups.flatMap((group) => {
      const entries = parts.filter((part) => findTool(part.id).group === group);
      if (entries.length === 0) {
        return [];
      }
      return [
        title({
          text: i18n.t(`home.groups.${group}`),
          bold: true,
          fontSize: 9,
          color: colors.muted,
          margin: [0, 8, 0, 0],
        }),
        ...entries.map((part) =>
          row(
            [
              { text: i18n.t(`tools.${part.id}.name`), linkToDestination: part.id },
              countsContent(part.counts),
              { pageReference: part.id, alignment: 'right', color: colors.muted },
            ],
            [width - 130, 90, 40],
          ),
        ),
      ];
    }),
  ];
  return body({ stack: blocks.map((block) => block.content), unbreakable: true });
}

const linePadding = {
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 5,
  paddingBottom: () => 5,
  vLineWidth: () => 0,
  hLineColor: () => colors.border,
};
const box = {
  hLineWidth: () => 0,
  vLineWidth: () => 0,
  paddingLeft: () => 10,
  paddingRight: () => 10,
  paddingTop: () => 6,
  paddingBottom: () => 6,
};
const layouts = {
  row: { ...linePadding, hLineWidth: (line: number) => (line === 0 ? 0 : 0.5) },
  section: { ...linePadding, paddingTop: () => 12, hLineWidth: (line: number) => 1 - line },
  value: { ...box, fillColor: () => colors.accentSurface },
  code: {
    ...box,
    vLineWidth: (line: number) => (line === 0 ? 1.5 : 0),
    vLineColor: () => colors.border,
  },
  sample: {
    hLineWidth: () => 0.5,
    vLineWidth: () => 0.5,
    hLineColor: () => colors.border,
    vLineColor: () => colors.border,
    paddingLeft: () => 2,
    paddingRight: () => 2,
    paddingTop: () => 2,
    paddingBottom: () => 2,
  },
  totals: {
    hLineWidth: () => totalsBorder,
    vLineWidth: () => totalsBorder,
    hLineColor: () => colors.border,
    vLineColor: () => colors.border,
    paddingLeft: () => totalsPadding,
    paddingRight: () => totalsPadding,
    paddingTop: () => 8,
    paddingBottom: () => 8,
  },
};

async function readFont(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`The font could not be read (${response.status}).`);
  }
  return response.arrayBuffer();
}

// The font has no narrow space, which French numbers use, and would draw invisible marks as boxes.
function printable(text: string): string {
  return text
    .replace(/[^\P{Zs} ]/gu, '\u00a0')
    .replace(/\t/g, '  ')
    .replace(/[\p{Cf}\p{Variation_Selector}]/gu, '');
}

export interface ReportPdf {
  blob: Blob;
  missing: string[];
}

export async function reportPdf(report: Report): Promise<ReportPdf> {
  const [regular, medium] = await Promise.all([readFont(regularFont), readFont(mediumFont)]);
  const parts = reportParts(report);
  const pageTitle = report.title || report.url;
  const credit = i18n.t('report.footer', [browser.runtime.getManifest().version]);
  const source = JSON.stringify([
    ...cover(report),
    totalsContent(parts),
    ...withTitles([
      ...priorityBlocks(parts),
      contentsBlock(parts),
      ...parts.flatMap((part) => [partTitle(part), ...partBlocks(part.id, report)]),
    ]),
  ]);
  const content: unknown = JSON.parse(source, (_key, value: unknown) =>
    typeof value === 'string' ? printable(value) : value,
  );

  pdfMake.addVirtualFileSystem({
    'regular.ttf': { data: new Uint8Array(regular) },
    'medium.ttf': { data: new Uint8Array(medium) },
  });
  pdfMake.setFonts({ Roboto: { normal: 'regular.ttf', bold: 'medium.ttf' } });
  pdfMake.setTableLayouts(layouts);
  // Everything is in the extension: a text of the page must never start a request.
  pdfMake.setUrlAccessPolicy(() => false);

  const blob = await pdfMake
    .createPdf({
      pageSize: 'A4',
      pageMargins: [margin, 56, margin, 56],
      language: report.locale,
      displayTitle: true,
      info: {
        title: i18n.t('report.documentTitle', [pageTitle]),
        creator: 'Panoplie',
        producer: 'Panoplie',
      },
      defaultStyle: {
        font: 'Roboto',
        fontSize: 10,
        lineHeight: 1.2,
        color: colors.text,
        // Joined letters such as "fi" would be lost when the text is copied, searched or read aloud.
        fontFeatures: { liga: false },
      },
      header: (page: number) =>
        page === 1
          ? null
          : {
              text: printable(shortened(pageTitle, headerLength)),
              color: colors.muted,
              fontSize: 8,
              noWrap: true,
              margin: [margin, 28, margin, 0],
            },
      footer: (page: number, pageCount: number) => ({
        columns: [
          { text: credit, link: websiteUrl, width: '*' },
          { text: `${page} / ${pageCount}`, alignment: 'right', width: 60 },
        ],
        color: colors.muted,
        fontSize: 8,
        margin: [margin, 20, margin, 0],
      }),
      content,
    })
    .getBlob();
  const has = fontCharacters(regular);
  return { blob, missing: missingCharacters(JSON.stringify(content), has) };
}
