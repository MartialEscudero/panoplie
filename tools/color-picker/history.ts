import { isHexColor } from './color';

const historySize = 12;

// The stored list syncs between devices and can be edited by hand.
export function knownColors(stored: unknown): string[] {
  return Array.isArray(stored) ? stored.filter(isHexColor) : [];
}

export function addColor(history: string[], hex: string): string[] {
  return [hex, ...history.filter((color) => color !== hex)].slice(0, historySize);
}
