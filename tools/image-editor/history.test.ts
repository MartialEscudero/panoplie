import { describe, expect, it } from 'vitest';
import { defaultBackdrop } from './backdrop';
import { changeHistory, startHistory, type Drawing } from './history';

function drawing(width: number): Drawing {
  return { crop: { x: 0, y: 0, width, height: 1 }, shapes: [], backdrop: defaultBackdrop };
}

describe('changeHistory', () => {
  it('undoes then redoes a change', () => {
    const changed = changeHistory(startHistory(drawing(1)), {
      type: 'change',
      drawing: drawing(2),
    });
    const undone = changeHistory(changed, { type: 'undo' });
    expect(undone.present).toEqual(drawing(1));
    expect(changeHistory(undone, { type: 'redo' }).present).toEqual(drawing(2));
  });

  it('forgets what was undone after a new change', () => {
    const undone = changeHistory(
      changeHistory(startHistory(drawing(1)), { type: 'change', drawing: drawing(2) }),
      { type: 'undo' },
    );
    expect(changeHistory(undone, { type: 'change', drawing: drawing(3) }).future).toEqual([]);
  });

  it('undoes small changes that follow each other together', () => {
    let history = startHistory(drawing(1));
    for (const width of [2, 3, 4]) {
      history = changeHistory(history, {
        type: 'change',
        drawing: drawing(width),
        merge: 'move-1',
      });
    }
    expect(changeHistory(history, { type: 'undo' }).present).toEqual(drawing(1));
  });

  it('does nothing when there is nothing to undo', () => {
    const history = startHistory(drawing(1));
    expect(changeHistory(history, { type: 'undo' })).toBe(history);
  });
});
