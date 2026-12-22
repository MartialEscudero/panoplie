import type { LandmarkRole, RawLandmark, RawLandmarks } from './collect';

export type LandmarkIssue = 'unnamed' | 'sameName' | 'nested';
export type PageIssue =
  | { kind: 'noMain' }
  | { kind: 'multiple'; role: (typeof topLevel)[number]; count: number }
  | { kind: 'outside'; count: number; samples: string[] };

export interface Landmark extends RawLandmark {
  issues: LandmarkIssue[];
}

export interface LandmarkReport {
  landmarks: Landmark[];
  pageIssues: PageIssue[];
  issueCount: number;
}

const repeatable: LandmarkRole[] = ['navigation', 'complementary', 'region', 'form', 'search'];
const topLevel = ['main', 'banner', 'contentinfo'] as const;

export function analyzeLandmarks(raw: RawLandmarks): LandmarkReport {
  const count = (role: LandmarkRole) => raw.landmarks.filter((item) => item.role === role).length;
  const landmarks = raw.landmarks.map((landmark) => {
    const issues: LandmarkIssue[] = [];
    if (repeatable.includes(landmark.role) && count(landmark.role) > 1) {
      if (landmark.name === '') {
        issues.push('unnamed');
      } else if (
        raw.landmarks.some(
          (other) =>
            other !== landmark &&
            other.role === landmark.role &&
            other.name.toLowerCase() === landmark.name.toLowerCase(),
        )
      ) {
        issues.push('sameName');
      }
    }
    if ((topLevel as readonly LandmarkRole[]).includes(landmark.role) && landmark.depth > 0) {
      issues.push('nested');
    }
    return { ...landmark, issues };
  });

  const pageIssues: PageIssue[] = [];
  if (count('main') === 0) {
    pageIssues.push({ kind: 'noMain' });
  }
  for (const role of topLevel) {
    if (count(role) > 1) {
      pageIssues.push({ kind: 'multiple', role, count: count(role) });
    }
  }
  if (raw.outsideCount > 0) {
    pageIssues.push({ kind: 'outside', count: raw.outsideCount, samples: raw.outsideTexts });
  }
  return {
    landmarks,
    pageIssues,
    issueCount:
      pageIssues.length + landmarks.reduce((total, item) => total + item.issues.length, 0),
  };
}
