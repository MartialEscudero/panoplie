import './filter-tabs.scss';

interface FilterTabsProps<Id extends string> {
  name: string;
  legend: string;
  options: { id: Id; label: string; count?: number }[];
  value: Id;
  onChange: (id: Id) => void;
}

// Radio buttons drawn as a segmented control: the keyboard and screen readers get native radios.
export function FilterTabs<Id extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: FilterTabsProps<Id>) {
  return (
    <fieldset className="filter-tabs">
      <legend className="visually-hidden">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.id}
          className={
            option.id === value
              ? 'filter-tabs__option filter-tabs__option--active'
              : 'filter-tabs__option'
          }
        >
          <input
            className="visually-hidden"
            type="radio"
            name={name}
            checked={option.id === value}
            onChange={() => onChange(option.id)}
          />
          {option.label}
          {option.count !== undefined && <span className="filter-tabs__count">{option.count}</span>}
        </label>
      ))}
    </fieldset>
  );
}
