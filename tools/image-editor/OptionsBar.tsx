import { Plus, Trash2 } from 'lucide-react';
import { FilterTabs } from '@/components/FilterTabs';
import { Icon } from '@/components/Icon';
import { Switch } from '@/components/Switch';
import { Tooltip } from '@/components/Tooltip';
import { i18n } from '@/utils/i18n';
import { backdropMargins, type Backdrop } from './backdrop';
import type { Rect, Shape, Size } from './shapes';
import {
  blurStrengths,
  colors,
  cropRatios,
  drawnKind,
  magnifications,
  sizes,
  type CropRatioId,
  type DrawingStyle,
  type EditorTool,
} from './tools';
import './options-bar.scss';

interface OptionsBarProps {
  tool: EditorTool;
  selected: Shape | null;
  style: DrawingStyle;
  crop: { rect: Rect; ratioId: CropRatioId } | null;
  backdrop: Backdrop;
  onStyle: (style: Partial<DrawingStyle>) => void;
  onRemove: () => void;
  onCropRatio: (id: CropRatioId) => void;
  onCropDone: (apply: boolean) => void;
  onBackdrop: (backdrop: Partial<Backdrop>) => void;
}

export function OptionsBar({
  tool,
  selected,
  style,
  crop,
  backdrop,
  onStyle,
  onRemove,
  onCropRatio,
  onCropDone,
  onBackdrop,
}: OptionsBarProps) {
  if (crop !== null) {
    return (
      <div className="options-bar">
        <FilterTabs
          name="crop-ratio"
          legend={i18n.t('imageEditor.ratios.legend')}
          options={cropRatios.map(({ id }) => ({
            id,
            label: id === 'free' || id === 'square' ? i18n.t(`imageEditor.ratios.${id}`) : id,
          }))}
          value={crop.ratioId}
          onChange={onCropRatio}
        />
        <span className="options-bar__text">
          {Math.round(crop.rect.width)} × {Math.round(crop.rect.height)} px
        </span>
        <span className="options-bar__end">
          <button className="button" type="button" onClick={() => onCropDone(false)}>
            {i18n.t('imageEditor.cancel')}
          </button>
          <button
            className="button button--primary options-bar__apply"
            type="button"
            onClick={() => onCropDone(true)}
          >
            {i18n.t('imageEditor.tools.crop')}
          </button>
        </span>
      </div>
    );
  }

  if (tool === 'backdrop') {
    return (
      <div className="options-bar">
        <FilterTabs
          name="backdrop-margin"
          legend={i18n.t('imageEditor.margins.legend')}
          options={backdropMargins.map((id) => ({
            id,
            label: i18n.t(`imageEditor.margins.${id}`),
          }))}
          value={backdrop.margin}
          onChange={(margin) => onBackdrop({ margin })}
        />
        {backdrop.margin === 'none' ? (
          <p className="options-bar__text">{i18n.t('imageEditor.backdropHelp')}</p>
        ) : (
          <>
            <ColorOption value={backdrop.color} onChange={(color) => onBackdrop({ color })} />
            <div>
              <Switch
                id="backdrop-shadow"
                label={i18n.t('imageEditor.shadow')}
                checked={backdrop.shadow}
                grouped
                onChange={(shadow) => onBackdrop({ shadow })}
              />
            </div>
          </>
        )}
      </div>
    );
  }

  const kind = selected?.kind ?? drawnKind(tool);
  if (kind === null) {
    return (
      <div className="options-bar">
        <p className="options-bar__text">{i18n.t('imageEditor.selectHelp')}</p>
      </div>
    );
  }
  return (
    <div className="options-bar">
      {kind === 'blur' ? (
        <StrengthOption
          value={selected?.kind === 'blur' ? selected.strength : style.strength}
          onChange={(strength) => onStyle({ strength })}
        />
      ) : (
        <>
          <ColorOption
            value={
              selected !== null && selected.kind !== 'blur'
                ? selected.color
                : kind === 'highlight'
                  ? style.highlightColor
                  : style.color
            }
            onChange={(color) =>
              onStyle(kind === 'highlight' ? { highlightColor: color } : { color })
            }
          />
          <SizeOption
            isText={kind === 'text' || kind === 'step'}
            value={selected !== null && selected.kind !== 'blur' ? selected.size : style.size}
            onChange={(size) => onStyle({ size })}
          />
          {kind === 'lens' && (
            <MagnificationOption
              value={selected?.kind === 'lens' ? selected.magnification : style.magnification}
              onChange={(magnification) => onStyle({ magnification })}
            />
          )}
        </>
      )}
      {selected !== null && (
        <span className="options-bar__end">
          <button className="button button--quiet" type="button" onClick={onRemove}>
            <Icon icon={Trash2} small />
            {i18n.t('imageEditor.remove')}
          </button>
        </span>
      )}
    </div>
  );
}

function ColorOption({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const isPreset = colors.some((color) => color.value === value);
  return (
    <fieldset className="options-bar__colors">
      <legend className="visually-hidden">{i18n.t('imageEditor.color')}</legend>
      {colors.map((color) => {
        const label = i18n.t(`imageEditor.colors.${color.id}`);
        return (
          <Tooltip key={color.id} label={label}>
            <label className="swatch" style={{ backgroundColor: color.value }}>
              <input
                className="visually-hidden"
                type="radio"
                name="editor-color"
                checked={value === color.value}
                onChange={() => onChange(color.value)}
              />
              <span className="visually-hidden">{label}</span>
            </label>
          </Tooltip>
        );
      })}
      <Tooltip label={i18n.t('imageEditor.colors.other')}>
        <label
          className={isPreset ? 'swatch swatch--other' : 'swatch swatch--other swatch--active'}
          style={isPreset ? {} : { backgroundColor: value }}
        >
          <span className="visually-hidden">{i18n.t('imageEditor.colors.other')}</span>
          {isPreset && <Icon icon={Plus} small />}
          <input
            className="swatch__input"
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </Tooltip>
    </fieldset>
  );
}

interface SizeOptionProps {
  isText: boolean;
  value: Size;
  onChange: (size: Size) => void;
}

function SizeOption({ isText, value, onChange }: SizeOptionProps) {
  const names = isText ? 'textSizes' : 'strokes';
  return (
    <fieldset className="options-bar__sizes">
      <legend className="visually-hidden">{i18n.t(`imageEditor.${names}.legend`)}</legend>
      {sizes.map((size) => {
        const label = i18n.t(`imageEditor.${names}.${size}`);
        return (
          <Tooltip key={size} label={label}>
            <label className={size === value ? 'size-option size-option--active' : 'size-option'}>
              <input
                className="visually-hidden"
                type="radio"
                name="editor-size"
                checked={size === value}
                onChange={() => onChange(size)}
              />
              <span className="visually-hidden">{label}</span>
              <span
                className={`size-option__sample size-option__sample--${isText ? 'text' : 'stroke'}-${size}`}
                aria-hidden="true"
              >
                {isText && 'A'}
              </span>
            </label>
          </Tooltip>
        );
      })}
    </fieldset>
  );
}

interface MagnificationOptionProps {
  value: number;
  onChange: (value: number) => void;
}

function MagnificationOption({ value, onChange }: MagnificationOptionProps) {
  return (
    <label className="options-bar__strength">
      {i18n.t('imageEditor.magnification')}
      <input
        className="options-bar__range"
        type="range"
        min={magnifications.min}
        max={magnifications.max}
        step={magnifications.step}
        value={value}
        aria-valuetext={`× ${value}`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      <output className="options-bar__value">× {value}</output>
    </label>
  );
}

function StrengthOption({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <>
      <label className="options-bar__strength">
        {i18n.t('imageEditor.blurStrength')}
        <input
          className="options-bar__range"
          type="range"
          min={blurStrengths.min}
          max={blurStrengths.max}
          value={value}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
      </label>
      <p className="options-bar__text">{i18n.t('imageEditor.blurHelp')}</p>
    </>
  );
}
