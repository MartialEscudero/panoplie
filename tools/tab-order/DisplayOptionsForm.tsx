import { useState } from 'react';
import { i18n } from '@/utils/i18n';
import { ErrorText } from '@/components/ErrorText';
import { HighlightColorButton } from '@/components/HighlightColorButton';
import { Chevron } from '@/components/Chevron';
import { errorMessage } from '@/utils/error-message';
import { displayOptions, type DisplayOptions } from './display-options';

interface DisplayOptionsFormProps {
  options: DisplayOptions;
}

const toggles = ['dots', 'path', 'boxes'] as const;

export function DisplayOptionsForm({ options }: DisplayOptionsFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function save(next: DisplayOptions): void {
    setError(null);
    displayOptions.setValue(next).catch((reason: unknown) => {
      setError(i18n.t('tabOrder.options.saveError', [errorMessage(reason)]));
    });
  }

  return (
    <details className="tab-order__options" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="tab-order__options-summary">
        <Chevron open={open} />
        {i18n.t('tabOrder.options.title')}
      </summary>
      <div className="tab-order__options-body">
        <HighlightColorButton />
        <fieldset className="tab-order__fieldset">
          <legend className="tab-order__legend">{i18n.t('tabOrder.options.show')}</legend>
          {toggles.map((toggle) => (
            <label key={toggle} className="tab-order__check">
              <input
                className="tab-order__check-input"
                type="checkbox"
                checked={options[toggle]}
                onChange={(event) => save({ ...options, [toggle]: event.target.checked })}
              />
              {i18n.t(`tabOrder.options.${toggle}`)}
            </label>
          ))}
        </fieldset>
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </details>
  );
}
