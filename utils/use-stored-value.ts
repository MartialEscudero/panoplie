import { useEffect, useState } from 'react';
import type { WxtStorageItem } from 'wxt/utils/storage';

interface StoredValue<T> {
  value: T | null;
  error: unknown;
}

export function useStoredValue<T>(item: WxtStorageItem<T, Record<string, never>>): StoredValue<T> {
  const [state, setState] = useState<StoredValue<T>>({ value: null, error: null });

  useEffect(() => {
    let active = true;
    // A change seen by watch is newer than the first read, which may answer later.
    let changed = false;
    item.getValue().then(
      (value) => {
        if (active && !changed) {
          setState({ value, error: null });
        }
      },
      (error: unknown) => {
        if (active && !changed) {
          setState({ value: null, error });
        }
      },
    );
    const unwatch = item.watch((value) => {
      changed = true;
      setState({ value, error: null });
    });
    return () => {
      active = false;
      unwatch();
    };
  }, [item]);

  return state;
}
