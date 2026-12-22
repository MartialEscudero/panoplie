import './switch.scss';

interface SwitchProps {
  id: string;
  label: string;
  checked: boolean;
  grouped?: boolean;
  onChange: (checked: boolean) => void;
}

export function Switch({ id, label, checked, grouped = false, onChange }: SwitchProps) {
  return (
    <div className={grouped ? 'switch switch--grouped' : 'switch'}>
      <label className="switch__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="switch__input"
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
