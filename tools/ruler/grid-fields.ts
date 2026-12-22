import type { GridOptions } from './grid';

export type GridField = keyof GridOptions;

export const gridFields: Record<GridField, { min: number; max: number }> = {
  columns: { min: 1, max: 48 },
  gutter: { min: 0, max: 200 },
  margin: { min: 0, max: 500 },
  maxWidth: { min: 100, max: 5000 },
};

// An empty maximum width means none. Anything else out of the limits gives null.
export function parseField(field: GridField, text: string): number | null {
  const value = text.trim();
  if (value === '') {
    return field === 'maxWidth' ? 0 : null;
  }
  const { min, max } = gridFields[field];
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}
