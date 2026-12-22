import { isHexColor } from '../tools/color-picker/color';
import type { ExportChoice } from '../tools/image-editor/formats';
import type { GridOptions } from '../tools/ruler/grid';
import { parseField, type GridField } from '../tools/ruler/grid-fields';
import type { DisplayOptions } from '../tools/tab-order/display-options';
import { knownFavorites, type ToolId } from './tools';
import type { DisplayMode } from './display-mode';
import type { Language } from './i18n';
import { mapProviders, type MapProvider } from './map-providers';
import { palettes, type Palette } from './palettes';
import type { Theme } from './preferences';
import { isCustomProfileShape, knownProfiles, type CustomProfile } from './profiles';

export interface Settings {
  displayMode: DisplayMode;
  theme: Theme;
  palette: Palette;
  language: Language;
  mapProvider: MapProvider;
  favorites: ToolId[];
  profiles: CustomProfile[];
  supportCardHidden: boolean;
  highlightColor: string;
  tabOrderDisplay: DisplayOptions;
  grid: GridOptions;
  captureExport: ExportChoice;
}

const fileFormat = { app: 'panoplie', version: 1 };

export function serializeSettings(settings: Settings): string {
  return `${JSON.stringify({ ...fileFormat, settings }, null, 2)}\n`;
}

function oneOf<T extends string>(values: readonly T[]): (value: unknown) => value is T {
  return (value): value is T => values.includes(value as T);
}

const gridKeys: GridField[] = ['columns', 'gutter', 'margin', 'maxWidth'];

const validators: { [Key in keyof Settings]: (value: unknown) => value is Settings[Key] } = {
  displayMode: oneOf(['popup', 'sidepanel']),
  theme: oneOf(['system', 'light', 'dark']),
  palette: oneOf(palettes),
  language: oneOf(['system', 'fr', 'en', 'es', 'de']),
  mapProvider: oneOf(mapProviders),
  favorites: (value): value is ToolId[] =>
    Array.isArray(value) && value.every((id) => typeof id === 'string'),
  profiles: (value): value is CustomProfile[] =>
    Array.isArray(value) && value.every(isCustomProfileShape),
  supportCardHidden: (value): value is boolean => typeof value === 'boolean',
  highlightColor: isHexColor,
  tabOrderDisplay: (value): value is DisplayOptions => {
    const options = value as DisplayOptions;
    return (
      typeof value === 'object' &&
      value !== null &&
      [options.dots, options.path, options.boxes].every((flag) => typeof flag === 'boolean')
    );
  },
  grid: (value): value is GridOptions => {
    const grid = value as GridOptions;
    return (
      typeof value === 'object' &&
      value !== null &&
      gridKeys.every(
        (key) =>
          typeof grid[key] === 'number' &&
          // 0 stands for no maximum width, which the form leaves empty.
          ((key === 'maxWidth' && grid[key] === 0) || parseField(key, String(grid[key])) !== null),
      )
    );
  },
  captureExport: (value): value is ExportChoice => {
    const choice = value as ExportChoice;
    return (
      typeof value === 'object' &&
      value !== null &&
      oneOf(['png', 'jpeg', 'webp', 'pdf'])(choice.format) &&
      Number.isInteger(choice.quality) &&
      choice.quality >= 30 &&
      choice.quality <= 100
    );
  },
};

// A file from an older version can miss settings: those keep their current value.
export function parseSettings(text: string): Partial<Settings> {
  const file: unknown = JSON.parse(text);
  if (typeof file !== 'object' || file === null) {
    throw new Error('The file does not hold a JSON object.');
  }
  const { app, version, settings } = file as {
    app?: unknown;
    version?: unknown;
    settings?: unknown;
  };
  if (app !== fileFormat.app) {
    throw new Error('The file is not a Panoplie settings export.');
  }
  if (version !== fileFormat.version) {
    throw new Error(`Version ${String(version)} of the settings file is not supported.`);
  }
  if (typeof settings !== 'object' || settings === null) {
    throw new Error('The file has no settings.');
  }
  const parsed: Partial<Record<keyof Settings, unknown>> = {};
  for (const key of Object.keys(validators) as (keyof Settings)[]) {
    const value = (settings as Record<string, unknown>)[key];
    if (value === undefined) {
      continue;
    }
    if (!validators[key](value)) {
      throw new Error(`The "${key}" setting has an invalid value.`);
    }
    // An old backup can name a tool removed since: the other favorites are still imported.
    if (key === 'favorites') {
      parsed[key] = knownFavorites(value);
    } else if (key === 'profiles') {
      parsed[key] = knownProfiles(value);
    } else {
      parsed[key] = value;
    }
  }
  return parsed as Partial<Settings>;
}
