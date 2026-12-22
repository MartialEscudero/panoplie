import { describe, expect, it } from 'vitest';
import { highlightJson, parseJsonLd } from './json-ld';

describe('parseJsonLd', () => {
  it('formats the JSON and lists its types', () => {
    const block = parseJsonLd(
      '{"@context":"https://schema.org","@type":"Organization","name":"Panoplie"}',
    );
    expect(block.types).toEqual(['Organization']);
    expect(block.text).toBe(
      '{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "Panoplie"\n}',
    );
    expect(block.error).toBeNull();
  });

  it('finds the types of a graph and of arrays, once each', () => {
    const block = parseJsonLd(
      JSON.stringify({
        '@graph': [
          { '@type': 'WebSite' },
          { '@type': ['WebPage', 'FAQPage'] },
          { '@type': 'WebSite' },
        ],
      }),
    );
    expect(block.types).toEqual(['WebSite', 'WebPage', 'FAQPage']);
  });

  it('keeps invalid JSON as written, with the error', () => {
    const block = parseJsonLd('  {"@type": "Product",}  ');
    expect(block.types).toEqual([]);
    expect(block.text).toBe('{"@type": "Product",}');
    expect(block.error).not.toBeNull();
  });
});

describe('parseJsonLd with hostile content', () => {
  it('reports JSON nested too deeply instead of failing', () => {
    const block = parseJsonLd('['.repeat(20_000) + ']'.repeat(20_000));
    expect(block.value).toBeNull();
    expect(block.error).not.toBeNull();
  });
});

describe('highlightJson', () => {
  it('tells keys, strings, numbers and literals apart', () => {
    expect(highlightJson('{"a": "b:c", "n": -1.5e3, "t": true, "z": null}')).toEqual([
      { kind: 'plain', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'string', text: '"b:c"' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"n"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'number', text: '-1.5e3' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"t"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'literal', text: 'true' },
      { kind: 'plain', text: ', ' },
      { kind: 'key', text: '"z"' },
      { kind: 'plain', text: ':' },
      { kind: 'plain', text: ' ' },
      { kind: 'literal', text: 'null' },
      { kind: 'plain', text: '}' },
    ]);
  });

  it('keeps escaped quotes inside strings', () => {
    expect(highlightJson('"say \\"hi\\""')).toEqual([{ kind: 'string', text: '"say \\"hi\\""' }]);
  });
});
