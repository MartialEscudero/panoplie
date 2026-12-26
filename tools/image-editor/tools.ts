import {
  Circle,
  createLucideIcon,
  Crop,
  Highlighter,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Square,
  Type,
  SquareSquare,
  ZoomIn,
  type LucideIcon,
} from 'lucide-react';
import type { ShapeKind, Size } from './shapes';

const CircleOne = createLucideIcon('CircleOne', [
  ['circle', { cx: '12', cy: '12', r: '10', key: 'circle' }],
  ['path', { d: 'M10 9.5 12.5 8v8', key: 'one' }],
]);

// Dots that fade towards the edges, the usual sign of a blur: Lucide has none.
const BlurDots = createLucideIcon('BlurDots', [
  ['circle', { cx: '9.17', cy: '3.5', r: '1.1', fill: 'currentColor', stroke: 'none', key: '0' }],
  ['circle', { cx: '14.83', cy: '3.5', r: '1.1', fill: 'currentColor', stroke: 'none', key: '1' }],
  ['circle', { cx: '3.5', cy: '9.17', r: '1.1', fill: 'currentColor', stroke: 'none', key: '2' }],
  ['circle', { cx: '9.17', cy: '9.17', r: '2.1', fill: 'currentColor', stroke: 'none', key: '3' }],
  ['circle', { cx: '14.83', cy: '9.17', r: '2.1', fill: 'currentColor', stroke: 'none', key: '4' }],
  ['circle', { cx: '20.5', cy: '9.17', r: '1.1', fill: 'currentColor', stroke: 'none', key: '5' }],
  ['circle', { cx: '3.5', cy: '14.83', r: '1.1', fill: 'currentColor', stroke: 'none', key: '6' }],
  ['circle', { cx: '9.17', cy: '14.83', r: '2.1', fill: 'currentColor', stroke: 'none', key: '7' }],
  [
    'circle',
    { cx: '14.83', cy: '14.83', r: '2.1', fill: 'currentColor', stroke: 'none', key: '8' },
  ],
  ['circle', { cx: '20.5', cy: '14.83', r: '1.1', fill: 'currentColor', stroke: 'none', key: '9' }],
  ['circle', { cx: '9.17', cy: '20.5', r: '1.1', fill: 'currentColor', stroke: 'none', key: '10' }],
  [
    'circle',
    { cx: '14.83', cy: '20.5', r: '1.1', fill: 'currentColor', stroke: 'none', key: '11' },
  ],
]);

export type EditorTool = 'select' | 'crop' | 'backdrop' | ShapeKind;

// What a tool draws on the image, if anything.
export function drawnKind(tool: EditorTool): ShapeKind | null {
  return tool === 'select' || tool === 'crop' || tool === 'backdrop' ? null : tool;
}

export const editorTools: { id: EditorTool; icon: LucideIcon; key: string; first?: boolean }[] = [
  { id: 'select', icon: MousePointer2, key: 'V' },
  { id: 'crop', icon: Crop, key: 'C' },
  { id: 'backdrop', icon: SquareSquare, key: 'B' },
  { id: 'arrow', icon: MoveUpRight, key: 'A', first: true },
  { id: 'rect', icon: Square, key: 'R' },
  { id: 'ellipse', icon: Circle, key: 'E' },
  { id: 'pen', icon: Pencil, key: 'D' },
  { id: 'highlight', icon: Highlighter, key: 'H' },
  { id: 'text', icon: Type, key: 'T', first: true },
  { id: 'step', icon: CircleOne, key: 'N' },
  { id: 'blur', icon: BlurDots, key: 'F' },
  { id: 'lens', icon: ZoomIn, key: 'L' },
];

export const colors = [
  { id: 'red', value: '#e0241b' },
  { id: 'orange', value: '#f08a00' },
  { id: 'yellow', value: '#ffd52e' },
  { id: 'green', value: '#1f9d4d' },
  { id: 'blue', value: '#1f6feb' },
  { id: 'black', value: '#161a22' },
  { id: 'white', value: '#ffffff' },
] as const;

export const sizes: Size[] = ['small', 'medium', 'large'];

export interface DrawingStyle {
  color: string;
  highlightColor: string;
  size: Size;
  strength: number;
  magnification: number;
}

export const defaultStyle: DrawingStyle = {
  color: colors[0].value,
  highlightColor: colors[2].value,
  size: 'medium',
  strength: 20,
  magnification: 2,
};

// Under this minimum, a usual text can still be read.
export const blurStrengths = { min: 16, max: 40 };

export const magnifications = { min: 1.5, max: 4, step: 0.5 };

export const cropRatios = [
  { id: 'free', value: null },
  { id: 'square', value: 1 },
  { id: '16:9', value: 16 / 9 },
  { id: '4:3', value: 4 / 3 },
] as const;

export type CropRatioId = (typeof cropRatios)[number]['id'];
