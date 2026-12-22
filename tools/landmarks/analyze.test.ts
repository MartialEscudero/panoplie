import { describe, expect, it } from 'vitest';
import { analyzeLandmarks } from './analyze';
import type { RawLandmark } from './collect';

function landmark(overrides: Partial<RawLandmark>): RawLandmark {
  return {
    domIndex: 0,
    role: 'main',
    tag: 'main',
    name: '',
    depth: 0,
    rendered: true,
    ...overrides,
  };
}

describe('analyzeLandmarks', () => {
  it('accepts a simple page', () => {
    const report = analyzeLandmarks({
      landmarks: [
        landmark({ role: 'banner', tag: 'header' }),
        landmark({ role: 'navigation', tag: 'nav' }),
        landmark({ role: 'main' }),
        landmark({ role: 'contentinfo', tag: 'footer' }),
      ],
      outsideTexts: [],
      outsideCount: 0,
    });
    expect(report.issueCount).toBe(0);
  });

  it('reports a missing main and content outside the landmarks', () => {
    const report = analyzeLandmarks({ landmarks: [], outsideTexts: ['Hello'], outsideCount: 4 });
    expect(report.pageIssues).toEqual([
      { kind: 'noMain' },
      { kind: 'outside', count: 4, samples: ['Hello'] },
    ]);
  });

  it('asks repeated landmarks for distinct names', () => {
    const report = analyzeLandmarks({
      landmarks: [
        landmark({ role: 'main' }),
        landmark({ role: 'navigation', tag: 'nav', name: 'Menu' }),
        landmark({ role: 'navigation', tag: 'nav', name: 'menu' }),
        landmark({ role: 'navigation', tag: 'nav' }),
      ],
      outsideTexts: [],
      outsideCount: 0,
    });
    expect(report.landmarks.map((item) => item.issues)).toEqual([
      [],
      ['sameName'],
      ['sameName'],
      ['unnamed'],
    ]);
  });

  it('flags several or nested main, banner and contentinfo landmarks', () => {
    const report = analyzeLandmarks({
      landmarks: [landmark({ role: 'main' }), landmark({ role: 'main', depth: 1 })],
      outsideTexts: [],
      outsideCount: 0,
    });
    expect(report.pageIssues).toEqual([{ kind: 'multiple', role: 'main', count: 2 }]);
    expect(report.landmarks[1]?.issues).toEqual(['nested']);
  });
});
