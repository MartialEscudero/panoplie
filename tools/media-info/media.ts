import type { ExpandedTags } from 'exifreader';

export type MediaKind = 'image' | 'video' | 'audio';

// An SVG opened alone is a document of its own, not a media viewer.
export function mediaKind(contentType: string): MediaKind | null {
  if (contentType === 'image/svg+xml') {
    return null;
  }
  const kind = contentType.split('/')[0];
  return kind === 'image' || kind === 'video' || kind === 'audio' ? kind : null;
}

export function formatBytes(bytes: number, locale: string): string {
  const exact = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'byte',
    unitDisplay: 'long',
  }).format(bytes);
  const units = ['kilobyte', 'megabyte', 'gigabyte'] as const;
  let value = bytes / 1000;
  let index = 0;
  if (value < 1) {
    return exact;
  }
  while (value >= 1000 && index < units.length - 1) {
    value /= 1000;
    index += 1;
  }
  const rounded = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[index],
    maximumFractionDigits: 1,
  }).format(value);
  return `${rounded} (${exact})`;
}

export function formatDuration(seconds: number): string | null {
  if (!Number.isFinite(seconds)) {
    return null;
  }
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

export const metadataKeys = [
  'camera',
  'lens',
  'taken',
  'exposure',
  'aperture',
  'iso',
  'focal',
  'software',
  'author',
  'copyright',
] as const;

export type MetadataKey = (typeof metadataKeys)[number];

export interface MetadataSummary {
  details: { key: MetadataKey; value: string }[];
  location: { latitude: number; longitude: number } | null;
  all: { group: string; name: string; value: string }[];
}

const longestValue = 300;

// Thumbnails and multi-picture data are binary, and gps only repeats the exif GPS tags as numbers.
const skippedGroups = new Set(['thumbnail', 'Thumbnail', 'mpf', 'gps', 'metadataRange']);

function text(tag: { description: unknown } | undefined): string | null {
  const value = typeof tag?.description === 'string' ? tag.description.trim() : '';
  return value === '' ? null : value;
}

function cameraName(make: string | null, model: string | null): string | null {
  if (make === null || model === null) {
    return model ?? make;
  }
  return model.toLowerCase().startsWith(make.toLowerCase()) ? model : `${make} ${model}`;
}

// Exif writes dates as 2024:05:01 12:30:00.
function takenDate(value: string | null): string | null {
  return value?.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3') ?? null;
}

function isDescribed(tag: unknown): tag is { description: unknown } {
  return typeof tag === 'object' && tag !== null && 'description' in tag;
}

export function summarizeMetadata(tags: ExpandedTags): MetadataSummary {
  const exif = tags.exif ?? {};
  const exposure = text(exif.ExposureTime);
  const values: Record<MetadataKey, string | null> = {
    camera: cameraName(text(exif.Make), text(exif.Model)),
    lens: text(exif.LensModel),
    taken: takenDate(text(exif.DateTimeOriginal)),
    exposure: exposure === null ? null : `${exposure} s`,
    aperture: text(exif.FNumber),
    iso: text(exif.ISOSpeedRatings),
    focal: text(exif.FocalLength),
    software: text(exif.Software),
    author: text(exif.Artist),
    copyright: text(exif.Copyright),
  };
  const details = metadataKeys.flatMap((key) => {
    const value = values[key];
    return value === null ? [] : [{ key, value }];
  });

  const { Latitude: latitude, Longitude: longitude } = tags.gps ?? {};
  const location =
    latitude !== undefined && longitude !== undefined ? { latitude, longitude } : null;

  const all: MetadataSummary['all'] = [];
  for (const [group, groupTags] of Object.entries(tags as Record<string, unknown>)) {
    if (skippedGroups.has(group) || typeof groupTags !== 'object' || groupTags === null) {
      continue;
    }
    for (const [name, tag] of Object.entries(groupTags)) {
      const value = name === '_raw' || !isDescribed(tag) ? null : text(tag);
      if (value !== null) {
        all.push({
          group,
          name,
          value: value.length > longestValue ? `${value.slice(0, longestValue)}…` : value,
        });
      }
    }
  }

  return { details, location, all };
}
