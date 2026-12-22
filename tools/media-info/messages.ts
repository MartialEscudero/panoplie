import type { MapProvider } from '@/utils/map-providers';
import type { Theme } from '@/utils/preferences';
import type { MediaKind, MetadataKey } from './media';

export const mediaPageMessage = { type: 'panoplie-media-page' } as const;
export const mediaSetupRequest = { type: 'panoplie-media-setup' } as const;

function hasType(message: unknown, type: string): boolean {
  return (
    typeof message === 'object' && message !== null && 'type' in message && message.type === type
  );
}

export function isMediaPageMessage(message: unknown): boolean {
  return hasType(message, mediaPageMessage.type);
}

export function isMediaSetupRequest(message: unknown): boolean {
  return hasType(message, mediaSetupRequest.type);
}

interface FileMessage {
  url: string;
  kind: MediaKind;
}

function isFileMessage(message: unknown, type: string): message is FileMessage {
  if (!hasType(message, type)) {
    return false;
  }
  const { url, kind } = message as Partial<FileMessage>;
  return (
    typeof url === 'string' &&
    url.startsWith('file:') &&
    (kind === 'image' || kind === 'video' || kind === 'audio')
  );
}

export function localMediaRequest(url: string, kind: MediaKind) {
  return { type: 'panoplie-media-file', url, kind } as const;
}

export function isLocalMediaRequest(message: unknown): message is FileMessage {
  return isFileMessage(message, 'panoplie-media-file');
}

export function mediaReadRequest(url: string, kind: MediaKind) {
  return { type: 'panoplie-media-read', url, kind } as const;
}

export function isMediaReadRequest(message: unknown): message is FileMessage {
  return isFileMessage(message, 'panoplie-media-read');
}

export const pageTextKeys = [
  'bubble',
  'title',
  'hide',
  'expand',
  'close',
  'loading',
  'error',
  'file',
  'type',
  'weight',
  'dimensions',
  'duration',
  'unavailable',
  'metadata',
  'noMetadata',
  'metadataError',
  'location',
  'locationWarning',
  'allMetadata',
] as const;

// The page script cannot read the extension's messages.json files, so the background translates for it.
export interface MediaSetup {
  locale: string;
  theme: Theme;
  colors: { light: string; dark: string };
  texts: Record<(typeof pageTextKeys)[number], string>;
  newTab: string;
  mapProvider: MapProvider;
  mapLink: string;
  metadataLabels: Record<MetadataKey, string>;
}
