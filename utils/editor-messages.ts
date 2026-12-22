import type { Rect } from './rect';

// One screen of a page: the picture of the tab, and how far the page was scrolled.
export interface CaptureTile {
  source: string;
  scrollX: number;
  scrollY: number;
}

export interface CaptureRegion extends Rect {
  viewportWidth: number;
  cut: boolean;
}

// What the editor opens: a capture comes as a list of tiles, sent one by one because of the message size limit.
export type EditorInput =
  | { kind: 'capture'; name: string; tileCount: number; region: CaptureRegion }
  | { kind: 'image'; name: string; source: string }
  | { kind: 'error'; error: string };

interface EditImageRequest {
  type: 'panoplie-edit-image';
  name: string;
  source: string;
}

interface EditorRequest {
  type: 'panoplie-editor-input' | 'panoplie-editor-tile';
  id: string;
  index: number;
}

export const editButtonSetupRequest = { type: 'panoplie-edit-button-setup' } as const;

export function editImageRequest(name: string, source: string): EditImageRequest {
  return { type: 'panoplie-edit-image', name, source };
}

export function editorInputRequest(id: string): EditorRequest {
  return { type: 'panoplie-editor-input', id, index: 0 };
}

export function editorTileRequest(id: string, index: number): EditorRequest {
  return { type: 'panoplie-editor-tile', id, index };
}

export type EditorMessage = EditImageRequest | EditorRequest | typeof editButtonSetupRequest;

const editorTypes: EditorMessage['type'][] = [
  'panoplie-edit-button-setup',
  'panoplie-edit-image',
  'panoplie-editor-input',
  'panoplie-editor-tile',
];

export function isEditorMessage(message: unknown): message is EditorMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    editorTypes.includes((message as EditorMessage).type)
  );
}
