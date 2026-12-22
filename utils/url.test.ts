import { describe, expect, it } from 'vitest';
import { pageHost } from './url';

describe('pageHost', () => {
  it('returns the host of a web page', () => {
    expect(pageHost('https://www.example.com/path?query=1')).toBe('www.example.com');
    expect(pageHost('http://localhost:3000/')).toBe('localhost');
  });

  it('returns null for pages that are not served over HTTP', () => {
    expect(pageHost('chrome://extensions/')).toBeNull();
    expect(pageHost('file:///Users/me/index.html')).toBeNull();
    expect(pageHost('about:blank')).toBeNull();
  });
});
