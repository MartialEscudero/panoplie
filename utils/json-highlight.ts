export type JsonToken = { kind: 'key' | 'string' | 'number' | 'literal' | 'plain'; text: string };

const tokenPattern =
  /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

export function highlightJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let end = 0;
  for (const match of text.matchAll(tokenPattern)) {
    if (match.index > end) {
      tokens.push({ kind: 'plain', text: text.slice(end, match.index) });
    }
    const [whole, string, colon] = match;
    if (string === undefined) {
      tokens.push({ kind: /^[-\d]/.test(whole) ? 'number' : 'literal', text: whole });
    } else if (colon === undefined) {
      tokens.push({ kind: 'string', text: string });
    } else {
      tokens.push({ kind: 'key', text: string }, { kind: 'plain', text: colon });
    }
    end = match.index + whole.length;
  }
  if (end < text.length) {
    tokens.push({ kind: 'plain', text: text.slice(end) });
  }
  return tokens;
}
