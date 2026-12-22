import { useEffect, useState } from 'react';
import { lastActionClick } from './display-mode';

// Counts clicks on the toolbar icon in this window: each one grants activeTab again.
export function useActionClicks(windowId: number): number {
  const [count, setCount] = useState(0);

  useEffect(
    () =>
      lastActionClick.watch((click) => {
        if (click !== null && click.windowId === windowId) {
          setCount((value) => value + 1);
        }
      }),
    [windowId],
  );

  return count;
}
