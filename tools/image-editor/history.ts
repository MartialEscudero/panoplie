import type { Backdrop } from './backdrop';
import type { Rect, Shape } from './shapes';

export interface Drawing {
  crop: Rect;
  shapes: Shape[];
  backdrop: Backdrop;
}

export interface History {
  past: Drawing[];
  present: Drawing;
  future: Drawing[];
  // Set while small changes follow each other, such as key presses: they are undone together.
  merge: string | null;
}

export type HistoryAction =
  { type: 'change'; drawing: Drawing; merge?: string } | { type: 'undo' | 'redo' };

export function startHistory(drawing: Drawing): History {
  return { past: [], present: drawing, future: [], merge: null };
}

export function changeHistory(history: History, action: HistoryAction): History {
  const { past, present, future } = history;
  if (action.type === 'change') {
    const { drawing, merge = null } = action;
    const merged = merge !== null && merge === history.merge;
    return { past: merged ? past : [...past, present], present: drawing, future: [], merge };
  }
  if (action.type === 'undo') {
    const previous = past.at(-1);
    return previous === undefined
      ? history
      : { past: past.slice(0, -1), present: previous, future: [present, ...future], merge: null };
  }
  const [next, ...others] = future;
  return next === undefined
    ? history
    : { past: [...past, present], present: next, future: others, merge: null };
}
