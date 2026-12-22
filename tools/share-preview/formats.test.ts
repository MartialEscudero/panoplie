import { describe, expect, it } from 'vitest';
import { hasFormat, naturalFormat, networks, type Format, type Network } from './formats';
import { buildPreview, type ImageInfo } from './share';

function preview(tags: Record<string, string>, touchIcon = '') {
  return buildPreview({
    url: 'https://example.com/guide',
    lang: 'en',
    title: 'Title',
    description: '',
    themeColor: '',
    icon: '',
    touchIcon,
    tags: Object.entries(tags).map(([key, value]) => ({ key, value })),
  });
}

function all(
  tags: Record<string, string>,
  size: ImageInfo | null,
  touchIcon?: string,
): Record<Network, Format> {
  const built = preview(tags, touchIcon);
  return Object.fromEntries(
    networks.map((network) => [network, naturalFormat(network, built, size)]),
  ) as Record<Network, Format>;
}

const image = { 'og:image': 'https://example.com/a.png' };
const large = { width: 1200, height: 630, bytes: 100_000 };

describe('naturalFormat', () => {
  it('uses the large format of each network with a full set of tags', () => {
    expect(all({ ...image, 'twitter:card': 'summary_large_image' }, large)).toEqual({
      facebook: 'large',
      x: 'large',
      linkedin: 'small',
      bluesky: 'large',
      whatsapp: 'large',
      imessage: 'large',
      telegram: 'large',
      slack: 'large',
      discord: 'large',
    });
  });

  it('follows the declared card on X, Slack and Discord', () => {
    expect(all({ ...image, 'twitter:card': 'summary' }, large)).toMatchObject({
      x: 'small',
      slack: 'small',
      discord: 'small',
    });
    expect(all(image, large)).toMatchObject({ x: 'small', slack: 'large', discord: 'small' });
  });

  it('falls back to a small image or none when the image is too small', () => {
    expect(all(image, { width: 250, height: 250, bytes: null })).toMatchObject({
      facebook: 'small',
      whatsapp: 'small',
      telegram: 'small',
    });
    expect(all(image, { width: 100, height: 100, bytes: null })).toMatchObject({
      facebook: 'none',
      x: 'none',
      imessage: 'none',
    });
  });

  it('uses the small WhatsApp format for a heavy or very wide image', () => {
    expect(all(image, { ...large, bytes: 700 * 1024 }).whatsapp).toBe('small');
    expect(all(image, { width: 2000, height: 400, bytes: null }).whatsapp).toBe('small');
  });

  it('shows no image without og:image, except the touch icon in Messages', () => {
    expect(new Set(Object.values(all({}, null)))).toEqual(new Set(['none']));
    expect(all({}, null, 'https://example.com/icon.png').imessage).toBe('small');
  });

  it('treats an image of unknown size as large enough', () => {
    expect(all(image, null)).toMatchObject({ facebook: 'large', whatsapp: 'large' });
  });
});

describe('hasFormat', () => {
  it('knows that Bluesky has no small format', () => {
    expect(networks.filter((network) => !hasFormat(network, 'small'))).toEqual(['bluesky']);
  });
});
