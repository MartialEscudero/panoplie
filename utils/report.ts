import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';
import { analyzeContrast } from '@/tools/contrast/analyze';
import { collectContrast, textLimit, textSelector } from '@/tools/contrast/collect';
import { collectFonts } from '@/tools/fonts/collect';
import { fetchPageHeaders } from '@/tools/http-headers/fetch';
import { analyzeFields } from '@/tools/forms/analyze';
import { collectFields, fieldSelector } from '@/tools/forms/collect';
import { analyzeHeadings, type HeadingReport } from '@/tools/heading-map/analyze';
import { collectHeadings, headingSelector } from '@/tools/heading-map/collect';
import { analyzeImages } from '@/tools/image-alt/analyze';
import { collectImages, imageSelector } from '@/tools/image-alt/collect';
import { collectJsonLd } from '@/tools/json-ld/collect';
import { parseJsonLd, type JsonLdBlock } from '@/tools/json-ld/json-ld';
import { analyzeLandmarks } from '@/tools/landmarks/analyze';
import { collectLandmarks, landmarkRoles, landmarkSelector } from '@/tools/landmarks/collect';
import { collectPerformance } from '@/tools/performance/collect';
import { analyzeSeo, type Check } from '@/tools/seo/analyze';
import { collectSeo, type RawSeo } from '@/tools/seo/collect';
import { measureText } from '@/tools/seo/measure';
import { collectShare, type RawShare } from '@/tools/share-preview/collect';
import {
  buildPreview,
  checkTags,
  imageFindings,
  type Finding as ShareFinding,
  type SharePreview,
} from '@/tools/share-preview/share';
import { loadImageInfo, type ImageState } from '@/tools/share-preview/use-image-info';
import { isWebPage, loadSiteFiles, type SiteFiles } from '@/tools/site-files/load';
import { analyzeTargets } from '@/tools/target-size/analyze';
import { collectTargets, targetSelector } from '@/tools/target-size/collect';
import { getActiveTab, runInTab } from './active-tab';
import {
  contrastReport,
  fontsReport,
  formsReport,
  imageAltReport,
  performanceReport,
  targetSizeReport,
  type AuditData,
} from './report-audits';
import type { ReportSection } from './report-sections';

export interface ShareReport {
  raw: RawShare;
  preview: SharePreview;
  image: ImageState;
  findings: ShareFinding[];
}

export interface Report extends AuditData {
  url: string;
  title: string;
  createdAt: string;
  seo: { raw: RawSeo; checks: Check[] } | null;
  headingMap: HeadingReport | null;
  jsonLd: JsonLdBlock[] | null;
  sharePreview: ShareReport | null;
}

const headersTimeout = 15000;

// Injected into the page: no imports and no outer variables.
function collectPage(): { url: string; title: string } {
  return { url: location.href, title: document.title.replace(/\s+/g, ' ').trim() };
}

async function shareReport(raw: RawShare, locale: string): Promise<ShareReport> {
  const preview = buildPreview(raw);
  const image: ImageState =
    preview.image === null ? { status: 'none' } : await loadImageInfo(preview.image);
  return { raw, preview, image, findings: [...checkTags(raw), ...imageFindings(image, locale)] };
}

function reportKey(id: string) {
  return `session:report-${id}` as const;
}

// The report travels to its tab through session storage, which the browser empties when it closes.
export async function openReport(sections: ReportSection[]): Promise<void> {
  const tab = await getActiveTab();
  const locale = document.documentElement.lang;
  const wants = (section: ReportSection) => sections.includes(section);
  const pageScan = runInTab(tab.id, collectPage, []);
  const [
    page,
    seo,
    headings,
    jsonLd,
    share,
    images,
    landmarks,
    contrast,
    targets,
    fields,
    siteFiles,
    httpHeaders,
    fonts,
    performance,
  ] = await Promise.all([
    pageScan,
    wants('seo') ? runInTab(tab.id, collectSeo, []) : null,
    wants('headingMap') ? runInTab(tab.id, collectHeadings, [headingSelector]) : null,
    wants('jsonLd') ? runInTab(tab.id, collectJsonLd, []) : null,
    wants('sharePreview')
      ? runInTab(tab.id, collectShare, []).then((raw) => shareReport(raw, locale))
      : null,
    wants('imageAlt') ? runInTab(tab.id, collectImages, [imageSelector]) : null,
    wants('landmarks')
      ? runInTab(tab.id, collectLandmarks, [landmarkSelector, landmarkRoles])
      : null,
    wants('contrast') ? runInTab(tab.id, collectContrast, [textSelector, textLimit]) : null,
    wants('targetSize') ? runInTab(tab.id, collectTargets, [targetSelector]) : null,
    wants('forms') ? runInTab(tab.id, collectFields, [fieldSelector]) : null,
    wants('siteFiles')
      ? pageScan.then(async ({ url }): Promise<SiteFiles | 'notWeb'> =>
          isWebPage(url) ? (await loadSiteFiles(tab.id, url)).files : 'notWeb',
        )
      : null,
    wants('httpHeaders')
      ? runInTab(tab.id, fetchPageHeaders, [headersTimeout]).then((raw) => raw ?? 'notWeb')
      : null,
    wants('fonts') ? runInTab(tab.id, collectFonts, []) : null,
    wants('performance') ? runInTab(tab.id, collectPerformance, []) : null,
  ]);
  const report: Report = {
    url: page.url,
    title: page.title,
    createdAt: new Date().toISOString(),
    locale,
    seo: seo && { raw: seo, checks: analyzeSeo(seo, measureText) },
    headingMap: headings && analyzeHeadings(headings),
    jsonLd: jsonLd && jsonLd.sources.map(parseJsonLd),
    sharePreview: share,
    imageAlt: images && imageAltReport(analyzeImages(images)),
    landmarks: landmarks && analyzeLandmarks(landmarks),
    contrast: contrast && contrastReport(analyzeContrast(contrast), contrast.truncated),
    targetSize: targets && targetSizeReport(analyzeTargets(targets)),
    forms: fields && formsReport(analyzeFields(fields)),
    siteFiles,
    httpHeaders,
    fonts: fonts && fontsReport(fonts),
    performance: performance && performanceReport(performance),
  };
  const id = crypto.randomUUID();
  await storage.setItem(reportKey(id), report);
  await browser.tabs.create({ url: `${browser.runtime.getURL('/report.html')}?id=${id}` });
}

export type ReportRead = Promise<{ report: Report } | { error: unknown }>;

export async function readReport(id: string): Promise<Report> {
  const report = await storage.getItem<Report>(reportKey(id));
  if (report === null) {
    throw new Error(
      'This report is no longer available: create it again from Panoplie to show it.',
    );
  }
  // Session storage is small: a report leaves it as soon as its tab has read it.
  await storage.removeItem(reportKey(id));
  return report;
}
