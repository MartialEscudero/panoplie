import { useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { gridOptions, type GridOptions } from './grid';
import { gridFields, parseField, type GridField } from './grid-fields';

const fields: GridField[] = ['columns', 'gutter', 'margin', 'maxWidth'];

export function GridForm({ options }: { options: GridOptions }) {
  const [texts, setTexts] = useState(
    () =>
      new Map(
        fields.map((field) => [
          field,
          field === 'maxWidth' && options[field] === 0 ? '' : String(options[field]),
        ]),
      ),
  );
  const [saveError, setSaveError] = useState<string | null>(null);

  // Only a value the grid can use is kept: the grid stays as it was during the typing.
  function change(field: GridField, text: string): void {
    setTexts(new Map(texts).set(field, text));
    const value = parseField(field, text);
    if (value !== null) {
      setSaveError(null);
      gridOptions
        .setValue({ ...options, [field]: value })
        .catch((error: unknown) =>
          setSaveError(i18n.t('ruler.grid.saveError', [errorMessage(error)])),
        );
    }
  }

  return (
    <div className="ruler__fields">
      {fields.map((field) => {
        const text = texts.get(field) ?? '';
        const invalid = parseField(field, text) === null;
        const { min, max } = gridFields[field];
        return (
          <div key={field} className="ruler__field">
            <label className="ruler__label" htmlFor={`ruler-${field}`}>
              {i18n.t(`ruler.grid.${field}`)}
            </label>
            <input
              id={`ruler-${field}`}
              className={invalid ? 'ruler__input ruler__input--invalid' : 'ruler__input'}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={text}
              aria-invalid={invalid}
              aria-describedby={invalid ? `ruler-${field}-error` : undefined}
              onChange={(event) => change(field, event.target.value)}
            />
            {invalid && (
              <p id={`ruler-${field}-error`} className="ruler__field-error">
                {i18n.t('ruler.grid.limits', [String(min), String(max)])}
              </p>
            )}
          </div>
        );
      })}
      {saveError !== null && <ErrorText>{saveError}</ErrorText>}
    </div>
  );
}
