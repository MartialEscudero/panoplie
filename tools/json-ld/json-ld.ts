import { errorMessage } from '../../utils/error-message';

export interface JsonLdBlock {
  value: unknown;
  types: string[];
  text: string;
  error: string | null;
}

export type JsonToken = { kind: 'key' | 'string' | 'number' | 'literal' | 'plain'; text: string };

export function ownTypes(value: unknown): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [];
  }
  const type = (value as Record<string, unknown>)['@type'];
  return (Array.isArray(type) ? type : [type]).filter(
    (item): item is string => typeof item === 'string',
  );
}

function typesOf(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(typesOf);
  }
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  return [...ownTypes(value), ...typesOf((value as Record<string, unknown>)['@graph'])];
}

// Invalid JSON is shown as written, so the user can see and fix it.
export function parseJsonLd(source: string): JsonLdBlock {
  try {
    const value: unknown = JSON.parse(source);
    return {
      value,
      types: [...new Set(typesOf(value))],
      text: JSON.stringify(value, null, 2),
      error: null,
    };
  } catch (error: unknown) {
    return { value: null, types: [], text: source.trim(), error: errorMessage(error) };
  }
}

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
