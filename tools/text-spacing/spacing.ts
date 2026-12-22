import { browser } from 'wxt/browser';
import { runInTab } from '@/utils/active-tab';
import { announcePageEffects } from '@/utils/page-effects-event';
import { clippingSelector, collectClippedText, newlyClipped, type ClippedText } from './collect';

export const spacingProperties = ['lineHeight', 'paragraphs', 'letters', 'words'] as const;
export type SpacingProperty = (typeof spacingProperties)[number];

// User style sheets also reach shadow trees: Panoplie's own badge and views stay out.
const target = ':not(svg, svg *, [data-panoplie-ui], [data-panoplie-ui] *)';

// WCAG 1.4.12 values; a user style sheet with !important beats every page style.
const rules: Record<SpacingProperty, string> = {
  lineHeight: `${target} { line-height: 1.5 !important; }`,
  paragraphs: 'p:not([data-panoplie-ui] *) { margin-block-end: 2em !important; }',
  letters: `${target} { letter-spacing: 0.12em !important; }`,
  words: `${target} { word-spacing: 0.16em !important; }`,
};

function injection(tabId: number, property: SpacingProperty) {
  return {
    target: { tabId },
    css: `:root { --panoplie-spacing-${property}: 1 !important; } ${rules[property]}`,
    origin: 'USER',
  } as const;
}

export function isSpacingProperty(value: string): value is SpacingProperty {
  return spacingProperties.some((property) => property === value);
}

export async function setSpacing(
  tabId: number,
  property: SpacingProperty,
  applied: boolean,
): Promise<void> {
  await (applied
    ? browser.scripting.insertCSS(injection(tabId, property))
    : browser.scripting.removeCSS(injection(tabId, property)));
  announcePageEffects();
}

// Compares the page without and with the spacing, so text already cut by design is left out.
export async function findClippedText(
  tabId: number,
  applied: SpacingProperty[],
): Promise<ClippedText[]> {
  await Promise.all(applied.map((property) => setSpacing(tabId, property, false)));
  const before = await runInTab(tabId, collectClippedText, [clippingSelector]);
  await Promise.all(applied.map((property) => setSpacing(tabId, property, true)));
  const after = await runInTab(tabId, collectClippedText, [clippingSelector]);
  return newlyClipped(before, after);
}
