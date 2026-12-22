import type { ExpandedTags } from 'exifreader';
import { describe, expect, it } from 'vitest';
import { formatBytes, formatDuration, mediaKind, summarizeMetadata } from './media';

describe('mediaKind', () => {
  it('recognizes images, videos and sounds', () => {
    expect(mediaKind('image/jpeg')).toBe('image');
    expect(mediaKind('video/mp4')).toBe('video');
    expect(mediaKind('audio/mpeg')).toBe('audio');
  });

  it('ignores web pages and SVG documents', () => {
    expect(mediaKind('text/html')).toBeNull();
    expect(mediaKind('image/svg+xml')).toBeNull();
  });
});

describe('formatBytes', () => {
  it('shows small files in bytes only', () => {
    expect(formatBytes(512, 'en')).toBe('512 bytes');
  });

  it('shows a rounded size followed by the exact size', () => {
    expect(formatBytes(1_234_567, 'en')).toBe('1.2 MB (1,234,567 bytes)');
    expect(formatBytes(2_500, 'en')).toBe('2.5 kB (2,500 bytes)');
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    expect(formatDuration(75.4)).toBe('1:15');
    expect(formatDuration(3_725)).toBe('1:02:05');
  });

  it('returns null for a live stream', () => {
    expect(formatDuration(Infinity)).toBeNull();
  });
});

function tag(description: string) {
  return { id: 0, value: description, description };
}

describe('summarizeMetadata', () => {
  const tags = {
    exif: {
      Make: tag('Canon'),
      Model: tag('Canon EOS R5'),
      ExposureTime: tag('1/250'),
      FNumber: tag('f/2.8'),
      DateTimeOriginal: tag('2024:05:01 12:30:00'),
      Software: tag('  '),
    },
    gps: { Latitude: 48.8566, Longitude: 2.3522 },
    thumbnail: { Compression: tag('6') },
    xmp: { _raw: '<x:xmpmeta/>', Rating: tag('5') },
  } as unknown as ExpandedTags;
  const summary = summarizeMetadata(tags);

  it('picks the main details in a fixed order', () => {
    expect(summary.details).toEqual([
      { key: 'camera', value: 'Canon EOS R5' },
      { key: 'taken', value: '2024-05-01 12:30:00' },
      { key: 'exposure', value: '1/250 s' },
      { key: 'aperture', value: 'f/2.8' },
    ]);
  });

  it('reads the GPS position', () => {
    expect(summary.location).toEqual({ latitude: 48.8566, longitude: 2.3522 });
  });

  it('lists every described tag except binary and raw data', () => {
    expect(summary.all.map(({ group, name }) => `${group}.${name}`)).toEqual([
      'exif.Make',
      'exif.Model',
      'exif.ExposureTime',
      'exif.FNumber',
      'exif.DateTimeOriginal',
      'xmp.Rating',
    ]);
  });
});
