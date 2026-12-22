import { readEditing, stopEditing } from '@/tools/page-editor/editing';
import {
  readScriptsBlocked,
  readStylesDisabled,
  setScriptsBlocked,
  setStylesDisabled,
} from '@/tools/page-toggles/toggles';
import { hideReflowView, isReflowViewShown, reflowWidth } from '@/tools/reflow/view';
import { hideGrid, isGridShown } from '@/tools/ruler/grid';
import { readAppliedSpacing } from '@/tools/text-spacing/collect';
import {
  isSpacingProperty,
  setSpacing,
  spacingProperties,
  type SpacingProperty,
} from '@/tools/text-spacing/spacing';
import {
  isSimulation,
  readSimulation,
  setSimulation,
  type Simulation,
} from '@/tools/vision-simulator/vision';
import { runInTab } from './active-tab';
import { i18n } from './i18n';
import { announcePageEffects } from './page-effects-event';
import type { ToolId } from './tools';
import { pageHost } from './url';

export interface PageEffects {
  tabId: number;
  host: string | null;
  vision: Simulation | null;
  spacing: SpacingProperty[];
  stylesDisabled: boolean;
  scriptsBlocked: boolean;
  reflowView: boolean;
  grid: boolean;
  editing: boolean;
}

export const effectKeys = [
  'vision',
  'spacing',
  'styles',
  'scripts',
  'reflow',
  'grid',
  'editing',
] as const;
export type EffectKey = (typeof effectKeys)[number];

export function isEffectKey(value: unknown): value is EffectKey {
  return effectKeys.some((key) => key === value);
}

export async function readPageEffects(tab: { id: number; url?: string }): Promise<PageEffects> {
  const host = tab.url === undefined ? null : pageHost(tab.url);
  const [vision, spacing, stylesDisabled, scriptsBlocked, reflowView, grid, editing] =
    await Promise.all([
      runInTab(tab.id, readSimulation, []),
      runInTab(tab.id, readAppliedSpacing, [[...spacingProperties]]),
      readStylesDisabled(tab.id),
      readScriptsBlocked(tab.id, host),
      runInTab(tab.id, isReflowViewShown, []),
      runInTab(tab.id, isGridShown, []),
      runInTab(tab.id, readEditing, []),
    ]);
  return {
    tabId: tab.id,
    host,
    vision: isSimulation(vision) ? vision : null,
    spacing: spacing.filter(isSpacingProperty),
    stylesDisabled,
    scriptsBlocked,
    reflowView,
    grid,
    editing: editing.on || editing.edited,
  };
}

export function activeEffects(effects: PageEffects): EffectKey[] {
  const active: Record<EffectKey, boolean> = {
    vision: effects.vision !== null,
    spacing: effects.spacing.length > 0,
    styles: effects.stylesDisabled,
    scripts: effects.scriptsBlocked,
    reflow: effects.reflowView,
    grid: effects.grid,
    editing: effects.editing,
  };
  return effectKeys.filter((key) => active[key]);
}

export function hasPageEffects(effects: PageEffects): boolean {
  return activeEffects(effects).length > 0;
}

export async function removePageEffect(effects: PageEffects, key: EffectKey): Promise<void> {
  const { tabId, host } = effects;
  switch (key) {
    case 'vision':
      return setSimulation(tabId, null);
    case 'spacing':
      await Promise.all(effects.spacing.map((property) => setSpacing(tabId, property, false)));
      return;
    case 'styles':
      return setStylesDisabled(tabId, false);
    case 'scripts':
      if (host === null) {
        throw new Error('Scripts are blocked on a page with no web address.');
      }
      return setScriptsBlocked(tabId, host, false);
    case 'reflow':
      return hideReflowView(tabId);
    case 'grid':
      await runInTab(tabId, hideGrid, []);
      return announcePageEffects();
    case 'editing':
      await runInTab(tabId, stopEditing, [true]);
      return announcePageEffects();
  }
}

export async function removePageEffects(effects: PageEffects): Promise<void> {
  const active = activeEffects(effects);
  await Promise.all(
    active.filter((key) => key !== 'scripts').map((key) => removePageEffect(effects, key)),
  );
  // Unblocking scripts reloads the page, so it comes last.
  if (active.includes('scripts')) {
    await removePageEffect(effects, 'scripts');
  }
}

export interface EffectItem {
  key: EffectKey;
  toolId: ToolId;
  label: string;
}

const effectTools: Record<EffectKey, ToolId> = {
  vision: 'visionSimulator',
  spacing: 'textSpacing',
  styles: 'pageToggles',
  scripts: 'pageToggles',
  reflow: 'reflow',
  grid: 'ruler',
  editing: 'pageEditor',
};

function effectLabel(effects: PageEffects, key: EffectKey): string {
  switch (key) {
    case 'vision':
      if (effects.vision === null) {
        throw new Error('No vision simulation is applied to the page.');
      }
      return i18n.t('effects.vision', [i18n.t(`visionSimulator.options.${effects.vision}.name`)]);
    case 'spacing':
      return i18n.t('effects.spacing');
    case 'styles':
      return i18n.t('effects.styles');
    case 'scripts':
      return i18n.t('effects.scripts');
    case 'reflow':
      return i18n.t('effects.reflow', [String(reflowWidth)]);
    case 'grid':
      return i18n.t('effects.grid');
    case 'editing':
      return i18n.t('effects.editing');
  }
}

export function effectItems(effects: PageEffects): EffectItem[] {
  return activeEffects(effects).map((key) => ({
    key,
    toolId: effectTools[key],
    label: effectLabel(effects, key),
  }));
}
