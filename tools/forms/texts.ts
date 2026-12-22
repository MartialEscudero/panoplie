import type { AnalyzedField } from './analyze';

export function fieldKind(field: Pick<AnalyzedField, 'tag' | 'type'>): string {
  return field.tag === 'input' ? `<input type="${field.type}">` : `<${field.tag}>`;
}
