import { useId } from 'react';
import './segmented-control.scss';

interface SegmentedControlProps<Value extends string> {
  name: string;
  legend: string;
  options: { value: Value; label: string }[];
  value: Value | null;
  columns: 2 | 3;
  help?: string;
  card?: boolean;
  onChange: (value: Value) => void;
}

// The radios stay disabled until the stored value is read, so that no choice shows as selected by mistake.
export function SegmentedControl<Value extends string>({
  name,
  legend,
  options,
  value,
  columns,
  help,
  card = false,
  onChange,
}: SegmentedControlProps<Value>) {
  const helpId = useId();
  return (
    <fieldset className="segmented-control" aria-describedby={help ? helpId : undefined}>
      <legend
        className={
          card
            ? 'segmented-control__legend segmented-control__legend--small'
            : 'segmented-control__legend'
        }
      >
        {legend}
      </legend>
      {help && (
        <p id={helpId} className="segmented-control__help">
          {help}
        </p>
      )}
      <div
        className={`segmented-control__options segmented-control__options--${columns === 2 ? 'two' : 'three'}`}
      >
        {options.map((option) => (
          <label key={option.value} className="segmented-control__option">
            <input
              className="visually-hidden"
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={value === null}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
