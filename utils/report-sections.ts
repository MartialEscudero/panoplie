export const reportSections = [
  'seo',
  'jsonLd',
  'sharePreview',
  'siteFiles',
  'httpHeaders',
  'headingMap',
  'imageAlt',
  'landmarks',
  'contrast',
  'targetSize',
  'forms',
  'fonts',
  'performance',
] as const;
export type ReportSection = (typeof reportSections)[number];
