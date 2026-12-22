import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { highlightColor, highlightPresets } from '@/utils/preferences';
import { useStoredValue } from '@/utils/use-stored-value';
import { StatusText, type Status } from './StatusText';
import './highlight-color-picker.scss';

export function HighlightColorPicker({ legend, note }: { legend: string; note: string }) {
  const stored = useStoredValue(highlightColor);
  const [status, setStatus] = useState<Status | null>(null);
  const colorInput = useRef<HTMLInputElement>(null);
  const color = stored.value;
  const name = useId();
  const noteId = useId();

  function save(color: string): void {
    highlightColor.setValue(color).then(
      () => setStatus({ isError: false, message: i18n.t('highlight.saved') }),
      (error: unknown) =>
        setStatus({ isError: true, message: i18n.t('highlight.error', [errorMessage(error)]) }),
    );
  }

  // The native change event fires once the color is chosen, not on every move of the picker.
  const saveCustom = useEffectEvent((color: string) => save(color));

  useEffect(() => {
    const input = colorInput.current;
    if (!input) {
      return;
    }
    const onChange = () => saveCustom(input.value);
    input.addEventListener('change', onChange);
    return () => input.removeEventListener('change', onChange);
    // The input only exists once the color is read, and a new color gives a new input.
  }, [color]);
  const isPreset = highlightPresets.some((preset) => preset.value === color);
  const shownStatus: Status | null =
    stored.error !== null
      ? { isError: true, message: i18n.t('highlight.error', [errorMessage(stored.error)]) }
      : status;

  return (
    <div className="highlight-color-picker">
      <fieldset className="highlight-color-picker__group" aria-describedby={noteId}>
        <legend className="highlight-color-picker__legend">{legend}</legend>
        <p id={noteId} className="highlight-color-picker__note">
          {note}
        </p>
        <div className="highlight-color-picker__swatches">
          {highlightPresets.map((preset) => (
            <label key={preset.id} className="highlight-color-picker__swatch">
              <input
                className="highlight-color-picker__input"
                type="radio"
                name={name}
                checked={color === preset.value}
                disabled={color === null}
                onChange={() => save(preset.value)}
              />
              <span
                className="highlight-color-picker__color"
                style={{ backgroundColor: preset.value }}
                aria-hidden="true"
              />
              <span className="visually-hidden">{i18n.t(`highlight.colors.${preset.id}`)}</span>
            </label>
          ))}
          <label className="highlight-color-picker__custom">
            <span>{i18n.t('highlight.custom')}</span>
            {color !== null && (
              <input
                ref={colorInput}
                key={color}
                className={
                  isPreset
                    ? 'highlight-color-picker__custom-input'
                    : 'highlight-color-picker__custom-input highlight-color-picker__custom-input--active'
                }
                type="color"
                defaultValue={color}
              />
            )}
          </label>
        </div>
      </fieldset>
      <StatusText status={shownStatus} />
    </div>
  );
}
