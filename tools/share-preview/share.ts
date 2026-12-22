import { formatBytes } from '../../utils/format-units';
import type { RawShare } from './collect';
import type { ImageState } from './use-image-info';

export type Status = 'pass' | 'warn' | 'fail';

type CodeWithoutValue =
  | 'titleOk'
  | 'titleFallback'
  | 'titleMissing'
  | 'descriptionOk'
  | 'descriptionFallback'
  | 'descriptionMissing'
  | 'imageOk'
  | 'imageMissing'
  | 'imageAltOk'
  | 'imageAltMissing'
  | 'urlOk'
  | 'urlMissing'
  | 'typeMissing'
  | 'siteNameMissing'
  | 'cardMissing';

type CodeWithOneValue =
  | 'imageRelative'
  | 'typeOk'
  | 'siteNameOk'
  | 'cardOk'
  | 'cardUnknown'
  | 'imageUnreachable'
  | 'imageSizeOk'
  | 'imageRatio';

type CodeWithTwoValues = 'imageTooSmall' | 'imageSmall' | 'imageHeavy';

export type Finding =
  | { arity: 0; code: CodeWithoutValue; status: Status; values: [] }
  | { arity: 1; code: CodeWithOneValue; status: Status; values: [string] }
  | { arity: 2; code: CodeWithTwoValues; status: Status; values: [string, string] };

export type CardSize = 'summary' | 'summary_large_image';

export interface SharePreview {
  url: string;
  title: string;
  description: string;
  siteName: string;
  domain: string;
  image: string | null;
  imageAlt: string;
  icon: string | null;
  touchIcon: string | null;
  declaredCard: string;
  x: { card: CardSize; title: string; description: string; image: string | null; imageAlt: string };
}

export interface ImageInfo {
  width: number;
  height: number;
  bytes: number | null;
}

// Facebook and LinkedIn recommend 1200 x 630, refuse images under 200 x 200, and X refuses files over 5 MB.
export const recommendedSize = { width: 1200, height: 630 };
const minimumSide = 200;
export const maxBytes = 5 * 1024 * 1024;
const idealRatio = 1.91;
const cards = ['summary', 'summary_large_image', 'app', 'player'];

function finding0(code: CodeWithoutValue, status: Status): Finding {
  return { arity: 0, code, status, values: [] };
}

function finding1(code: CodeWithOneValue, status: Status, value: string): Finding {
  return { arity: 1, code, status, values: [value] };
}

function finding2(code: CodeWithTwoValues, status: Status, first: string, second: string): Finding {
  return { arity: 2, code, status, values: [first, second] };
}

export function tagValue(raw: RawShare, ...keys: string[]): string {
  for (const key of keys) {
    const tag = raw.tags.find((candidate) => candidate.key === key && candidate.value !== '');
    if (tag) {
      return tag.value;
    }
  }
  return '';
}

function absoluteUrl(value: string, base: string): string | null {
  return value !== '' && URL.canParse(value, base) ? new URL(value, base).href : null;
}

function webUrl(value: string): string | null {
  return /^https?:\/\//i.test(value) ? value : null;
}

export function buildPreview(raw: RawShare): SharePreview {
  const title = tagValue(raw, 'og:title') || raw.title;
  const description = tagValue(raw, 'og:description') || raw.description;
  const image = absoluteUrl(
    tagValue(raw, 'og:image', 'og:image:url', 'og:image:secure_url'),
    raw.url,
  );
  const imageAlt = tagValue(raw, 'og:image:alt');
  const ogUrl = tagValue(raw, 'og:url');
  const card = tagValue(raw, 'twitter:card');
  return {
    url: raw.url,
    title,
    description,
    siteName: tagValue(raw, 'og:site_name'),
    domain: new URL(URL.canParse(ogUrl) ? ogUrl : raw.url).hostname,
    image,
    imageAlt,
    icon: webUrl(raw.icon),
    touchIcon: webUrl(raw.touchIcon),
    declaredCard: card,
    x: {
      card: card === 'summary_large_image' ? card : 'summary',
      title: tagValue(raw, 'twitter:title') || title,
      description: tagValue(raw, 'twitter:description') || description,
      image: absoluteUrl(tagValue(raw, 'twitter:image', 'twitter:image:src'), raw.url) ?? image,
      imageAlt: tagValue(raw, 'twitter:image:alt') || imageAlt,
    },
  };
}

export function checkTags(raw: RawShare): Finding[] {
  const findings: Finding[] = [];
  if (tagValue(raw, 'og:title')) {
    findings.push(finding0('titleOk', 'pass'));
  } else {
    findings.push(raw.title ? finding0('titleFallback', 'warn') : finding0('titleMissing', 'fail'));
  }
  if (tagValue(raw, 'og:description')) {
    findings.push(finding0('descriptionOk', 'pass'));
  } else {
    findings.push(
      raw.description
        ? finding0('descriptionFallback', 'warn')
        : finding0('descriptionMissing', 'warn'),
    );
  }
  const image = tagValue(raw, 'og:image', 'og:image:url', 'og:image:secure_url');
  if (image === '') {
    findings.push(finding0('imageMissing', 'fail'));
  } else {
    findings.push(
      URL.canParse(image) ? finding0('imageOk', 'pass') : finding1('imageRelative', 'warn', image),
    );
    findings.push(
      tagValue(raw, 'og:image:alt')
        ? finding0('imageAltOk', 'pass')
        : finding0('imageAltMissing', 'warn'),
    );
  }
  findings.push(
    tagValue(raw, 'og:url') ? finding0('urlOk', 'pass') : finding0('urlMissing', 'warn'),
  );
  const type = tagValue(raw, 'og:type');
  findings.push(type ? finding1('typeOk', 'pass', type) : finding0('typeMissing', 'warn'));
  const siteName = tagValue(raw, 'og:site_name');
  findings.push(
    siteName ? finding1('siteNameOk', 'pass', siteName) : finding0('siteNameMissing', 'warn'),
  );
  const card = tagValue(raw, 'twitter:card');
  if (card === '') {
    findings.push(finding0('cardMissing', 'warn'));
  } else {
    findings.push(
      cards.includes(card)
        ? finding1('cardOk', 'pass', card)
        : finding1('cardUnknown', 'warn', card),
    );
  }
  return findings;
}

export function sizeText(width: number, height: number): string {
  return `${width} x ${height}`;
}

export function checkImage(info: ImageInfo, formatBytes: (bytes: number) => string): Finding[] {
  const findings: Finding[] = [];
  const size = sizeText(info.width, info.height);
  if (info.width < minimumSide || info.height < minimumSide) {
    findings.push(finding2('imageTooSmall', 'fail', size, sizeText(minimumSide, minimumSide)));
  } else if (info.width < recommendedSize.width || info.height < recommendedSize.height) {
    findings.push(
      finding2('imageSmall', 'warn', size, sizeText(recommendedSize.width, recommendedSize.height)),
    );
  } else {
    findings.push(finding1('imageSizeOk', 'pass', size));
  }
  const ratio = info.width / info.height;
  if (Math.abs(ratio - idealRatio) / idealRatio > 0.1) {
    findings.push(finding1('imageRatio', 'warn', ratio.toFixed(2)));
  }
  if (info.bytes !== null && info.bytes > maxBytes) {
    findings.push(finding2('imageHeavy', 'warn', formatBytes(info.bytes), formatBytes(maxBytes)));
  }
  return findings;
}

export function imageInfo(image: ImageState): ImageInfo | null {
  if (image.status !== 'ready') {
    return null;
  }
  return {
    width: image.width,
    height: image.height,
    bytes: 'value' in image.bytes ? image.bytes.value : null,
  };
}

export function imageFindings(image: ImageState, locale: string): Finding[] {
  if (image.status === 'error') {
    return [{ arity: 1, code: 'imageUnreachable', status: 'fail', values: [image.error] }];
  }
  const info = imageInfo(image);
  return info === null ? [] : checkImage(info, (bytes) => formatBytes(bytes, locale));
}
