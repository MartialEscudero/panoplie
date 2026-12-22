import { useId, useState } from 'react';
import { Chevron } from '@/components/Chevron';
import { StatusIcon } from '@/components/StatusIcon';
import { i18n } from '@/utils/i18n';
import type { FilledField, PlannedValue } from './collect';

export interface FormRow extends PlannedValue {
  // Absent as long as the value is only a proposal.
  result?: FilledField;
}

interface FormCardProps {
  name: string;
  rows: FormRow[];
  kept: number;
  defaultOpen: boolean;
  // Null when the button of the whole page does the same.
  onFill: (() => void) | null;
}

function Value({ row: { shown, value, result } }: { row: FormRow }) {
  const planned = shown || i18n.t('formFiller.checked');
  // The page can write the value its own way, such as a phone number without spaces.
  const text = result && result.accepted && shown === value ? String(result.value) : planned;
  return (
    <>
      <span className="form-card__value">{text}</span>
      {result?.accepted === false && (
        <span className="form-card__reason">{result.reason || i18n.t('formFiller.refused')}</span>
      )}
    </>
  );
}

export function FormCard({ name, rows, kept, defaultOpen, onFill }: FormCardProps) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const titleId = useId();
  const buttonId = useId();
  const refused = rows.filter(({ result }) => result?.accepted === false).length;
  const left = rows.filter(({ result }) => result === undefined).length;
  // What has to be corrected must not stay hidden.
  const open = chosen ?? (defaultOpen || refused > 0);
  const counts = [
    [left, 'toFill'],
    [rows.length - left - refused, 'filled'],
    [refused, 'toCheck'],
    [kept, 'kept'],
  ] as const;

  return (
    <section className="form-card" aria-labelledby={titleId}>
      <div className="form-card__header">
        <div className="form-card__heading">
          <h2 id={titleId} className="form-card__title">
            {name}
          </h2>
          <p className="form-card__counts">
            {counts
              .filter(([count]) => count > 0)
              .map(([count, key]) => i18n.t(`formFiller.${key}`, [String(count)]))
              .join(' · ')}
          </p>
        </div>
        {onFill !== null && (
          <button
            id={buttonId}
            className={
              left > 0 ? 'button button--small' : 'button button--small button--unavailable'
            }
            type="button"
            aria-labelledby={`${buttonId} ${titleId}`}
            // Not disabled: the button would lose the focus once the form is filled.
            aria-disabled={left === 0}
            onClick={() => {
              if (left > 0) {
                onFill();
              }
            }}
          >
            {i18n.t('formFiller.fillForm')}
          </button>
        )}
      </div>
      <details open={open} onToggle={(event) => setChosen(event.currentTarget.open)}>
        <summary className="form-card__summary">
          <Chevron open={open} />
          {i18n.t('formFiller.preview')}
        </summary>
        <dl className="form-card__list">
          {rows.map((row) => (
            <div key={row.id} className="form-card__row">
              <dt className="form-card__label">{row.label || i18n.t('formFiller.unnamed')}</dt>
              <dd className="form-card__content">
                <span className="form-card__texts">
                  <Value row={row} />
                </span>
                {row.result !== undefined && (
                  <>
                    <StatusIcon status={row.result.accepted ? 'pass' : 'warn'} />
                    <span className="visually-hidden">
                      {i18n.t(
                        row.result.accepted ? 'formFiller.statusDone' : 'formFiller.statusRefused',
                      )}
                    </span>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
