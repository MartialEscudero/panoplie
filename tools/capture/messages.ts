import { askBackground } from '@/utils/ask-background';
import type { CaptureRegion } from '@/utils/editor-messages';
import type { Theme } from '@/utils/preferences';

export type CaptureMode = 'visible' | 'zone' | 'page';

export const captureModes: CaptureMode[] = ['visible', 'zone', 'page'];

export interface PageTexts {
  modes: Record<CaptureMode, string>;
  menu: string;
  close: string;
  delay: string;
  delays: { seconds: number; label: string }[];
  zoneHelp: string;
  zoneParent: string;
  cancel: string;
  loading: string;
}

// Without a mode, the page asks for it in its menu.
export interface CaptureSetup {
  mode: CaptureMode | null;
  texts: PageTexts;
  theme: Theme;
  colors: { light: string; dark: string };
}

interface CaptureEnd {
  type: 'panoplie-capture-end';
  region: CaptureRegion | null;
  error: string | null;
}

interface TileRequest {
  type: 'panoplie-capture-tile';
  index: number;
  scrollX: number;
  scrollY: number;
}

const captureMenuRequest = { type: 'panoplie-capture-menu' } as const;
export const captureSetupRequest = { type: 'panoplie-capture-setup' } as const;

export function openCaptureMenu(): Promise<true> {
  return askBackground<true>(captureMenuRequest);
}

export function captureEnd(region: CaptureRegion | null, error: string | null): CaptureEnd {
  return { type: 'panoplie-capture-end', region, error };
}

export function tileRequest(index: number, scrollX: number, scrollY: number): TileRequest {
  return { type: 'panoplie-capture-tile', index, scrollX, scrollY };
}

export type CaptureMessage =
  CaptureEnd | TileRequest | typeof captureMenuRequest | typeof captureSetupRequest;

const captureTypes: CaptureMessage['type'][] = [
  'panoplie-capture-menu',
  'panoplie-capture-setup',
  'panoplie-capture-tile',
  'panoplie-capture-end',
];

export function isCaptureMessage(message: unknown): message is CaptureMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    captureTypes.includes((message as CaptureMessage).type)
  );
}
