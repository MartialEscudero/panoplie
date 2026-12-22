import { useState } from 'react';
import { i18n } from '@/utils/i18n';
import { palettes, type Palette } from '@/utils/palettes';
import { palette } from '@/utils/preferences';
import { useStoredValue } from '@/utils/use-stored-value';
import { errorMessage } from '@/utils/error-message';
import { StatusText, type Status } from './StatusText';
import './palette-setting.scss';

function errorStatus(error: unknown): Status {
  const detail = errorMessage(error);
  return { isError: true, message: i18n.t('settings.palette.error', [detail]) };
}

export function PaletteSetting() {
  const stored = useStoredValue(palette);
  const [status, setStatus] = useState<Status | null>(null);

  function select(value: Palette): void {
    palette.setValue(value).then(
      () => setStatus({ isError: false, message: i18n.t('settings.palette.saved') }),
      (error: unknown) => setStatus(errorStatus(error)),
    );
  }

  const shownStatus = stored.error ? errorStatus(stored.error) : status;

  return (
    <div className="palette-setting">
      <fieldset className="palette-setting__group">
        <legend className="palette-setting__legend">{i18n.t('settings.palette.legend')}</legend>
        <div className="palette-setting__options">
          {palettes.map((value) => (
            <label key={value} className="palette-setting__option">
              <input
                className="visually-hidden"
                type="radio"
                name="palette"
                value={value}
                checked={stored.value === value}
                disabled={stored.value === null}
                onChange={() => select(value)}
              />
              <span
                className={`palette-setting__preview palette-setting__preview--${value}`}
                aria-hidden="true"
              >
                <span className="palette-setting__half palette-setting__half--light">
                  <span className="palette-setting__sample" />
                  <span className="palette-setting__bar" />
                </span>
                <span className="palette-setting__half palette-setting__half--dark">
                  <span className="palette-setting__sample" />
                  <span className="palette-setting__bar" />
                </span>
              </span>
              {i18n.t(`settings.palette.names.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <StatusText status={shownStatus} />
    </div>
  );
}
