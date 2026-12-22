import {
  contrastStatuses,
  countTexts,
  type ContrastGroup,
  type ContrastStatus,
} from '@/tools/contrast/analyze';
import { colorsText, ratioText, verdictText } from '@/tools/contrast/texts';
import {
  countImages,
  imageStatuses,
  type AnalyzedImage,
  type ImageStatus,
} from '@/tools/image-alt/analyze';
import { imageIssueText, imageName } from '@/tools/image-alt/texts';
import type { LandmarkReport } from '@/tools/landmarks/analyze';
import { landmarkIssueText, pageIssueText, roleName } from '@/tools/landmarks/texts';
import { analyzeFonts, type FontFamily } from '@/tools/fonts/analyze';
import type { RawFonts } from '@/tools/fonts/collect';
import { countFields, type AnalyzedField, type FieldStatus } from '@/tools/forms/analyze';
import { fieldKind } from '@/tools/forms/texts';
import { analyzePerformance, type Metric, type Rating } from '@/tools/performance/analyze';
import type { RawPerformance } from '@/tools/performance/collect';
import { formatValue, loadingRows } from '@/tools/performance/texts';
import { analyzeHeaders, groupIds } from '@/tools/http-headers/analyze';
import type { RawHeaders } from '@/tools/http-headers/fetch';
import { findingText as headerFindingText } from '@/tools/http-headers/texts';
import type { SiteFiles } from '@/tools/site-files/load';
import { countTargets, type AnalyzedTarget, type TargetStatus } from '@/tools/target-size/analyze';
import { sizeText } from '@/tools/target-size/texts';
import { robotsLines, sitemapLines, sitemapsNote } from '@/tools/site-files/texts';
import { fileName } from './file-name';
import { formatBytes } from './format-units';
import { i18n } from './i18n';
import type { ReportSection } from './report-sections';
import { labelled } from './report-texts';

// A line without a status is a plain fact: it is neither good nor bad, and is not counted.
export interface AuditLine {
  status: 'pass' | 'warn' | 'fail' | null;
  label?: string;
  text: string;
  colors?: { foreground: string; background: string };
}

export interface AuditBlock {
  title: string | null;
  lines: AuditLine[];
}

export interface AuditSection {
  id: ReportSection;
  title: string;
  blocks: AuditBlock[];
}

export interface ImageAltReport {
  counts: Record<ImageStatus, number>;
  images: Pick<AnalyzedImage, 'kind' | 'name' | 'alt' | 'status' | 'issue'>[];
}

export interface ContrastReport {
  counts: Record<ContrastStatus, number>;
  truncated: boolean;
  groups: (Omit<ContrastGroup, 'items'> & { textCount: number; samples: string[] })[];
}

export interface TargetSizeReport {
  counts: Record<TargetStatus, number>;
  targets: Pick<AnalyzedTarget, 'tag' | 'name' | 'width' | 'height' | 'issue'>[];
}

export interface FormsReport {
  counts: Record<FieldStatus, number>;
  fields: Pick<AnalyzedField, 'tag' | 'type' | 'name' | 'status' | 'issues'>[];
}

export interface FontsReport {
  families: FontFamily[];
  files: RawFonts['files'];
}

export interface PerformanceReport {
  metrics: Metric[];
  raw: Pick<RawPerformance, 'navigation' | 'resources' | 'lcp'>;
}

export interface AuditData {
  locale: string;
  imageAlt: ImageAltReport | null;
  landmarks: LandmarkReport | null;
  contrast: ContrastReport | null;
  targetSize: TargetSizeReport | null;
  forms: FormsReport | null;
  siteFiles: SiteFiles | 'notWeb' | null;
  httpHeaders: RawHeaders | 'notWeb' | null;
  fonts: FontsReport | null;
  performance: PerformanceReport | null;
}

const ratingStatuses: Record<Rating, 'pass' | 'warn' | 'fail'> = {
  good: 'pass',
  needsImprovement: 'warn',
  poor: 'fail',
};

function sum(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, count) => total + count, 0);
}

function orPass(lines: AuditLine[], text: string): AuditLine[] {
  return lines.length > 0 ? lines : [{ status: 'pass', text }];
}

function imageAltSection(report: ImageAltReport): AuditSection {
  const lines: AuditLine[] = report.images.map((image) => ({
    status: image.status === 'fail' ? 'fail' : 'warn',
    label: `${i18n.t(`imageAlt.kinds.${image.kind}`)} ${imageName(image)}`,
    text: imageIssueText(image.issue),
  }));
  const total = sum(report.counts);
  return {
    id: 'imageAlt',
    title: i18n.t('tools.imageAlt.name'),
    blocks: [
      {
        title: [
          i18n.t('imageAlt.count', [String(total)]),
          ...imageStatuses.map((status) =>
            i18n.t(`imageAlt.summary.${status}`, [String(report.counts[status])]),
          ),
        ].join(' - '),
        lines: orPass(lines, i18n.t(total === 0 ? 'imageAlt.none' : 'imageAlt.allGood')),
      },
    ],
  };
}

function landmarksSection(report: LandmarkReport): AuditSection {
  return {
    id: 'landmarks',
    title: i18n.t('tools.landmarks.name'),
    blocks: [
      {
        title: i18n.t('landmarks.count', [String(report.landmarks.length)]),
        lines: [
          ...report.pageIssues.map((issue): AuditLine => ({
            status: 'warn',
            text: pageIssueText(issue),
          })),
          ...report.landmarks.map((landmark): AuditLine => {
            const name = `${roleName(landmark.role)} ${
              landmark.name ? i18n.t('common.quoted', [landmark.name]) : i18n.t('landmarks.unnamed')
            } <${landmark.tag}>`;
            return landmark.issues.length > 0
              ? {
                  status: 'warn',
                  label: name,
                  text: landmark.issues.map(landmarkIssueText).join(' ; '),
                }
              : { status: 'pass', text: name };
          }),
        ],
      },
    ],
  };
}

function contrastSection(report: ContrastReport, locale: string): AuditSection {
  const lines: AuditLine[] = report.groups.map((group) => ({
    status: group.status === 'fail' ? 'fail' : 'warn',
    label: `${ratioText(group, locale)} - ${colorsText(group)}`,
    text: [
      verdictText(group, locale),
      i18n.t('contrast.audit.texts', [String(group.textCount)]),
      group.samples.map((sample) => i18n.t('common.quoted', [sample])).join(' ; '),
    ].join(' - '),
    colors:
      group.background === null
        ? undefined
        : { foreground: group.foreground, background: group.background },
  }));
  if (report.counts.pass > 0 || lines.length === 0) {
    lines.push({
      status: 'pass',
      text: i18n.t('contrast.audit.summary.pass', [String(report.counts.pass)]),
    });
  }
  if (report.truncated) {
    lines.push({
      status: 'warn',
      text: i18n.t('contrast.audit.truncated', [String(sum(report.counts))]),
    });
  }
  return {
    id: 'contrast',
    title: i18n.t('tools.contrast.name'),
    blocks: [
      {
        title: contrastStatuses
          .map((status) =>
            i18n.t(`contrast.audit.summary.${status}`, [String(report.counts[status])]),
          )
          .join(' - '),
        lines,
      },
    ],
  };
}

function siteFilesSection(files: SiteFiles | 'notWeb'): AuditSection {
  const section = { id: 'siteFiles' as const, title: i18n.t('tools.siteFiles.name') };
  if (files === 'notWeb') {
    return {
      ...section,
      blocks: [{ title: null, lines: [{ status: 'warn', text: i18n.t('siteFiles.notWeb') }] }],
    };
  }
  const notRead: AuditLine[] =
    files.otherSitemaps.length > 0
      ? [
          {
            status: 'warn',
            text: labelled(i18n.t('siteFiles.sitemaps.notRead'), files.otherSitemaps.join(', ')),
          },
        ]
      : [];
  return {
    ...section,
    blocks: [
      { title: 'robots.txt', lines: robotsLines(files) },
      {
        title: i18n.t('siteFiles.sitemaps.title'),
        lines: [
          { status: files.declaredSitemaps > 0 ? 'pass' : 'warn', text: sitemapsNote(files) },
          ...notRead,
        ],
      },
      ...files.sitemaps.map((sitemap) => ({
        title: sitemap.file.url,
        lines: sitemapLines(sitemap),
      })),
    ],
  };
}

function httpHeadersSection(raw: RawHeaders | 'notWeb'): AuditSection {
  const section = { id: 'httpHeaders' as const, title: i18n.t('tools.httpHeaders.name') };
  if (raw === 'notWeb') {
    return {
      ...section,
      blocks: [{ title: null, lines: [{ status: 'warn', text: i18n.t('httpHeaders.notWeb') }] }],
    };
  }
  const checks = analyzeHeaders(raw);
  return {
    ...section,
    blocks: [
      {
        title: null,
        lines: [{ status: null, text: i18n.t('httpHeaders.redirects.reportNote') }],
      },
      ...groupIds
        .map((group) => ({
          title: i18n.t(`httpHeaders.groups.${group}`),
          lines: checks
            .filter((check) => check.group === group)
            .map((check) => ({
              status: check.status,
              label: check.header,
              text: headerFindingText(check.finding),
            })),
        }))
        .filter((block) => block.lines.length > 0),
    ],
  };
}

function countsTitle<Status extends string>(
  counts: Record<Status, number>,
  label: (status: Status) => string,
): string {
  return (Object.keys(counts) as Status[])
    .map((status) => labelled(label(status), String(counts[status])))
    .join(' - ');
}

function targetSizeSection(report: TargetSizeReport): AuditSection {
  const total = sum(report.counts);
  const lines: AuditLine[] = report.targets.map((target) => ({
    status: 'fail',
    label: `<${target.tag}> ${target.name === '' ? i18n.t('targetSize.noName') : i18n.t('common.quoted', [target.name])}`,
    text: `${sizeText(target.width, target.height)} - ${i18n.t(`targetSize.issues.${target.issue}`)}`,
  }));
  return {
    id: 'targetSize',
    title: i18n.t('tools.targetSize.name'),
    blocks: [
      {
        title: countsTitle(report.counts, (status) => i18n.t(`targetSize.counters.${status}`)),
        lines: orPass(lines, i18n.t(total === 0 ? 'targetSize.none' : 'targetSize.noneFailing')),
      },
    ],
  };
}

function formsSection(report: FormsReport): AuditSection {
  const total = sum(report.counts);
  const lines: AuditLine[] = report.fields.map((field) => ({
    status: field.status === 'fail' ? 'fail' : 'warn',
    label: `${fieldKind(field)} ${field.name === '' ? i18n.t('forms.noName') : i18n.t('common.quoted', [field.name])}`,
    text: field.issues.map((issue) => i18n.t(`forms.issues.${issue}`)).join(' ; '),
  }));
  return {
    id: 'forms',
    title: i18n.t('tools.forms.name'),
    blocks: [
      {
        title: countsTitle(report.counts, (status) => i18n.t(`forms.counters.${status}`)),
        lines: orPass(lines, i18n.t(total === 0 ? 'forms.none' : 'forms.noneToReview')),
      },
    ],
  };
}

function fontsSection(report: FontsReport, locale: string): AuditSection {
  const number = new Intl.NumberFormat(locale);
  const families: AuditLine[] = report.families.map((family) => ({
    status: family.source === 'notLoaded' ? 'warn' : null,
    label: `${family.first} (${i18n.t(`fonts.sources.${family.source}`)})`,
    text: `${family.stack} - ${i18n.t('fonts.used.details', [
      number.format(family.elements),
      family.sizes.map((size) => number.format(size)).join(', '),
      family.weights.join(', '),
    ])}`,
  }));
  const files: AuditLine[] = report.files.map((file) => ({
    status: null,
    label: fileName(file.url) || file.url,
    text: file.size > 0 ? formatBytes(file.size, locale) : i18n.t('fonts.files.unknownSize'),
  }));
  return {
    id: 'fonts',
    title: i18n.t('tools.fonts.name'),
    blocks: [
      {
        title: i18n.t('fonts.used.title'),
        lines:
          families.length > 0 ? families : [{ status: 'warn', text: i18n.t('fonts.used.none') }],
      },
      ...(files.length > 0 ? [{ title: i18n.t('fonts.files.title'), lines: files }] : []),
    ],
  };
}

function performanceSection(report: PerformanceReport, locale: string): AuditSection {
  const metrics: AuditLine[] = report.metrics.map((metric) => {
    const name = `${i18n.t(`performance.metrics.${metric.id}.short`)} (${i18n.t(`performance.metrics.${metric.id}.full`)})`;
    if (
      metric.state === 'unsupported' ||
      metric.state === 'missing' ||
      metric.state === 'noInteraction'
    ) {
      return { status: null, label: name, text: i18n.t(`performance.states.${metric.state}`) };
    }
    const rating = metric.rating ?? 'good';
    return {
      status: ratingStatuses[rating],
      label: name,
      text: `${formatValue(metric, locale)} - ${i18n.t(`performance.ratings.${rating}`)}`,
    };
  });
  const { lcp, resources } = report.raw;
  if (lcp !== null && lcp.element !== '') {
    metrics.push({ status: null, label: i18n.t('performance.lcpElement'), text: lcp.element });
  }
  const loading: AuditLine[] = loadingRows(report.raw, locale).map((row) => ({
    status: null,
    label: i18n.t(`performance.loading.${row.id}`),
    text: row.value,
  }));
  if (resources.unknownSizes > 0) {
    loading.push({
      status: null,
      text: i18n.t('performance.unknownSizes', [String(resources.unknownSizes)]),
    });
  }
  return {
    id: 'performance',
    title: i18n.t('tools.performance.name'),
    blocks: [
      { title: i18n.t('performance.metricsLabel'), lines: metrics },
      { title: i18n.t('performance.loading.title'), lines: loading },
    ],
  };
}

export function auditSections(data: AuditData): AuditSection[] {
  return [
    data.siteFiles && siteFilesSection(data.siteFiles),
    data.httpHeaders && httpHeadersSection(data.httpHeaders),
    data.imageAlt && imageAltSection(data.imageAlt),
    data.landmarks && landmarksSection(data.landmarks),
    data.contrast && contrastSection(data.contrast, data.locale),
    data.targetSize && targetSizeSection(data.targetSize),
    data.forms && formsSection(data.forms),
    data.fonts && fontsSection(data.fonts, data.locale),
    data.performance && performanceSection(data.performance, data.locale),
  ].filter((section) => section !== null);
}

// Only the targets and fields to fix travel with the report, as for the contrast.
export function targetSizeReport(targets: AnalyzedTarget[]): TargetSizeReport {
  return {
    counts: countTargets(targets),
    targets: targets
      .filter((target) => target.status === 'fail')
      .map(({ tag, name, width, height, issue }) => ({ tag, name, width, height, issue })),
  };
}

export function formsReport(fields: AnalyzedField[]): FormsReport {
  return {
    counts: countFields(fields),
    fields: fields
      .filter((field) => field.status !== 'pass')
      .map(({ tag, type, name, status, issues }) => ({ tag, type, name, status, issues })),
  };
}

export function fontsReport(raw: RawFonts): FontsReport {
  return { families: analyzeFonts(raw.usages, raw.faces), files: raw.files };
}

export function performanceReport(raw: RawPerformance): PerformanceReport {
  return {
    metrics: analyzePerformance(raw),
    raw: { navigation: raw.navigation, resources: raw.resources, lcp: raw.lcp },
  };
}

export function imageAltReport(images: AnalyzedImage[]): ImageAltReport {
  return {
    counts: countImages(images),
    images: images
      .filter((image) => image.status === 'fail' || image.status === 'warn')
      .map(({ kind, name, alt, status, issue }) => ({ kind, name, alt, status, issue })),
  };
}

// Only the texts to fix travel with the report: a page can hold thousands of passing texts.
export function contrastReport(groups: ContrastGroup[], truncated: boolean): ContrastReport {
  return {
    counts: countTexts(groups),
    truncated,
    groups: groups
      .filter((group) => group.status !== 'pass')
      .map(({ items, ...group }) => ({
        ...group,
        textCount: items.length,
        samples: items.slice(0, 3).map((item) => item.text),
      })),
  };
}

export function lineText(line: AuditLine): string {
  return line.label === undefined ? line.text : labelled(line.label, line.text);
}
