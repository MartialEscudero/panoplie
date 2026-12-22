import { describe, expect, it } from 'vitest';
import { captureName, imageName } from './image-names';

describe('captureName', () => {
  it('joins the site, the date and the time', () => {
    const date = new Date(2026, 11, 2, 9, 5);
    expect(captureName('https://www.example.com/page?a=1', date)).toBe(
      'www.example.com-2026-12-02-09h05',
    );
  });
});

describe('imageName', () => {
  it('removes the extension and the characters a file system refuses', () => {
    expect(imageName('photo.min.jpg')).toBe('photo.min');
    expect(imageName('a/b:c?.png')).not.toMatch(/[/:?]/);
  });

  it('never returns an empty name', () => {
    expect(imageName('')).not.toBe('');
    expect(imageName('.png')).not.toBe('');
  });
});
