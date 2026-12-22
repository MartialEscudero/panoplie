import { errorMessage } from '../../utils/error-message';
import { ownTypes } from '../../utils/json-types';

export interface JsonLdBlock {
  value: unknown;
  types: string[];
  text: string;
  error: string | null;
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
