import { useEffect } from 'react';
import { defaultHighlightColor, highlightColor } from './preferences';
import { useStoredValue } from './use-stored-value';

// Null until the stored color is read; the default color if it cannot be read, with the error in the console.
export function useHighlightColor(): string | null {
  const stored = useStoredValue(highlightColor);
  useEffect(() => {
    if (stored.error !== null) {
      console.error('Panoplie: the highlight color could not be read.', stored.error);
    }
  }, [stored.error]);
  return stored.value ?? (stored.error === null ? null : defaultHighlightColor);
}
