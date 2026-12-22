import { describe, expect, it } from 'vitest';
import { fileName } from './file-name';

describe('fileName', () => {
  it('returns the decoded last segment of the address', () => {
    expect(fileName('https://example.com/photos/mon%20chat.jpg?size=2')).toBe('mon chat.jpg');
  });

  it('keeps a name that cannot be decoded', () => {
    expect(fileName('https://example.com/100%.jpg')).toBe('100%.jpg');
  });

  it('reads a relative path and gives nothing for a folder', () => {
    expect(fileName('img/logo.png')).toBe('logo.png');
    expect(fileName('https://example.com/fonts/')).toBe('');
  });
});
