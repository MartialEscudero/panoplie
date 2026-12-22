import { i18n } from '@/utils/i18n';
import './json-view-switch.scss';

const views = ['tree', 'raw'] as const;
export type JsonView = (typeof views)[number];

interface JsonViewSwitchProps {
  name: string;
  legend: string;
  value: JsonView;
  onChange: (view: JsonView) => void;
}

export function JsonViewSwitch({ name, legend, value, onChange }: JsonViewSwitchProps) {
  return (
    <fieldset className="json-view-switch">
      <legend className="visually-hidden">{legend}</legend>
      {views.map((option) => (
        <label key={option} className="json-view-switch__option">
          <input
            className="json-view-switch__input visually-hidden"
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {i18n.t(`jsonView.${option}`)}
        </label>
      ))}
    </fieldset>
  );
}
