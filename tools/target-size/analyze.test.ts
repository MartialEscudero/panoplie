import { describe, expect, it } from 'vitest';
import { analyzeTargets } from './analyze';
import type { RawTarget } from './collect';

function target(domIndex: number, box: Partial<RawTarget>): RawTarget {
  return {
    domIndex,
    tag: 'button',
    name: `Target ${domIndex}`,
    left: 0,
    top: 0,
    width: 24,
    height: 24,
    rendered: true,
    inline: false,
    native: false,
    ...box,
  };
}

function issues(raw: RawTarget[]): string[] {
  return analyzeTargets(raw).map((result) => result.issue);
}

describe('analyzeTargets', () => {
  it('accepts targets of at least 24 by 24 pixels', () => {
    expect(issues([target(0, { width: 24, height: 40 })])).toEqual(['ok']);
  });

  it('accepts a small target with enough space around it', () => {
    expect(
      issues([
        target(0, { width: 16, height: 16 }),
        target(1, { left: 100, width: 16, height: 16 }),
      ]),
    ).toEqual(['spaced', 'spaced']);
  });

  it('fails small targets that sit too close together', () => {
    expect(
      issues([
        target(0, { width: 16, height: 16 }),
        target(1, { left: 18, width: 16, height: 16 }),
      ]),
    ).toEqual(['tooSmall', 'tooSmall']);
  });

  it('fails a small target whose circle touches a large target', () => {
    expect(
      issues([
        target(0, { width: 16, height: 16 }),
        target(1, { left: 18, width: 40, height: 40 }),
      ]),
    ).toEqual(['tooSmall', 'ok']);
  });

  it('ignores a target nested inside another one', () => {
    expect(
      issues([
        target(0, { width: 200, height: 40 }),
        target(1, { left: 10, top: 10, width: 16, height: 16 }),
      ]),
    ).toEqual(['ok', 'spaced']);
  });

  it('exempts links inside a sentence and native checkboxes', () => {
    expect(
      issues([
        target(0, { width: 40, height: 18, inline: true }),
        target(1, { top: 19, width: 13, height: 13, native: true }),
      ]),
    ).toEqual(['inline', 'native']);
  });

  it('leaves out targets that are not displayed', () => {
    expect(analyzeTargets([target(0, { rendered: false })])).toEqual([]);
  });
});
