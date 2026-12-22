import {
  Bot,
  Braces,
  Camera,
  ClipboardPen,
  Contrast,
  ImageOff,
  Paintbrush,
  PanelsTopLeft,
  Unlink,
  Eye,
  FilePenLine,
  FileImage,
  Gauge,
  Image,
  Layers,
  LetterText,
  Network,
  ListTree,
  MousePointerClick,
  Pipette,
  Ruler,
  Smartphone,
  TextCursorInput,
  TextSearch,
  ToggleRight,
  Type,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';

export type ToolGroup = 'seo' | 'accessibility' | 'development' | 'visual';

export type ToolId =
  | 'seo'
  | 'jsonLd'
  | 'sharePreview'
  | 'brokenLinks'
  | 'siteFiles'
  | 'httpHeaders'
  | 'headingMap'
  | 'imageAlt'
  | 'landmarks'
  | 'contrast'
  | 'tabOrder'
  | 'targetSize'
  | 'forms'
  | 'textSpacing'
  | 'reflow'
  | 'visionSimulator'
  | 'pageToggles'
  | 'formFiller'
  | 'fonts'
  | 'performance'
  | 'dataLayer'
  | 'capture'
  | 'imageEditor'
  | 'colorPicker'
  | 'ruler'
  | 'pageEditor'
  | 'mediaInfo';

export interface Tool {
  id: ToolId;
  group: ToolGroup;
  icon: LucideIcon;
}

export const toolGroups: ToolGroup[] = ['seo', 'accessibility', 'development', 'visual'];

export const tools: Tool[] = [
  {
    id: 'seo',
    group: 'seo',
    icon: TextSearch,
  },
  {
    id: 'jsonLd',
    group: 'seo',
    icon: Braces,
  },
  {
    id: 'sharePreview',
    group: 'seo',
    icon: Image,
  },
  {
    id: 'brokenLinks',
    group: 'seo',
    icon: Unlink,
  },
  {
    id: 'siteFiles',
    group: 'seo',
    icon: Bot,
  },
  {
    id: 'httpHeaders',
    group: 'seo',
    icon: Network,
  },
  {
    id: 'headingMap',
    group: 'accessibility',
    icon: ListTree,
  },
  {
    id: 'imageAlt',
    group: 'accessibility',
    icon: ImageOff,
  },
  {
    id: 'landmarks',
    group: 'accessibility',
    icon: PanelsTopLeft,
  },
  {
    id: 'contrast',
    group: 'accessibility',
    icon: Contrast,
  },
  {
    id: 'tabOrder',
    group: 'accessibility',
    icon: Waypoints,
  },
  {
    id: 'targetSize',
    group: 'accessibility',
    icon: MousePointerClick,
  },
  {
    id: 'forms',
    group: 'accessibility',
    icon: TextCursorInput,
  },
  {
    id: 'textSpacing',
    group: 'accessibility',
    icon: LetterText,
  },
  {
    id: 'reflow',
    group: 'accessibility',
    icon: Smartphone,
  },
  {
    id: 'visionSimulator',
    group: 'accessibility',
    icon: Eye,
  },
  {
    id: 'pageToggles',
    group: 'development',
    icon: ToggleRight,
  },
  {
    id: 'formFiller',
    group: 'development',
    icon: ClipboardPen,
  },
  {
    id: 'fonts',
    group: 'development',
    icon: Type,
  },
  {
    id: 'performance',
    group: 'development',
    icon: Gauge,
  },
  {
    id: 'dataLayer',
    group: 'development',
    icon: Layers,
  },
  {
    id: 'capture',
    group: 'visual',
    icon: Camera,
  },
  {
    id: 'imageEditor',
    group: 'visual',
    icon: Paintbrush,
  },
  {
    id: 'colorPicker',
    group: 'visual',
    icon: Pipette,
  },
  {
    id: 'ruler',
    group: 'visual',
    icon: Ruler,
  },
  {
    id: 'pageEditor',
    group: 'visual',
    icon: FilePenLine,
  },
  {
    id: 'mediaInfo',
    group: 'visual',
    icon: FileImage,
  },
];

export function findTool(id: ToolId): Tool {
  const tool = tools.find((candidate) => candidate.id === id);
  if (!tool) {
    throw new Error(`Panoplie: unknown tool "${id}".`);
  }
  return tool;
}

function isToolId(value: unknown): value is ToolId {
  return tools.some((tool) => tool.id === value);
}

export function toggleFavorite(favorites: ToolId[], id: ToolId): ToolId[] {
  return favorites.includes(id)
    ? favorites.filter((favorite) => favorite !== id)
    : [...favorites, id];
}

export function moveFavorite(favorites: ToolId[], id: ToolId, index: number): ToolId[] {
  const others = favorites.filter((favorite) => favorite !== id);
  return [...others.slice(0, index), id, ...others.slice(index)];
}

// Stored favorites can name tools removed in a later version, or be edited by hand.
export function knownFavorites(stored: unknown): ToolId[] {
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored.filter(isToolId).filter((id, index, list) => list.indexOf(id) === index);
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function matchesQuery(texts: string[], query: string): boolean {
  const needle = normalize(query);
  return needle === '' || texts.some((text) => normalize(text).includes(needle));
}
