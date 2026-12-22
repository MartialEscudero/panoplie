import { useState } from 'react';
import { i18n } from '@/utils/i18n';
import { theme, type Theme } from '@/utils/preferences';
import { useStoredValue } from '@/utils/use-stored-value';
import { errorMessage } from '@/utils/error-message';
import { SegmentedControl } from './SegmentedControl';
import { StatusText, type Status } from './StatusText';
import './theme-setting.scss';

function errorStatus(error: unknown): Status {
  const detail = errorMessage(error);
  return { isError: true, message: i18n.t('settings.theme.error', [detail]) };
}

export function ThemeSetting() {
  const stored = useStoredValue(theme);
  const [status, setStatus] = useState<Status | null>(null);

  const options: { value: Theme; label: string }[] = [
    { value: 'system', label: i18n.t('settings.theme.system') },
    { value: 'light', label: i18n.t('settings.theme.light') },
    { value: 'dark', label: i18n.t('settings.theme.dark') },
  ];

  function select(value: Theme): void {
    theme.setValue(value).then(
      () => setStatus({ isError: false, message: i18n.t('settings.theme.saved') }),
      (error: unknown) => setStatus(errorStatus(error)),
    );
  }

  const shownStatus = stored.error ? errorStatus(stored.error) : status;

  return (
    <div className="theme-setting">
      <SegmentedControl
        name="theme"
        legend={i18n.t('settings.theme.legend')}
        options={options}
        value={stored.value}
        columns={3}
        onChange={select}
      />
      <StatusText status={shownStatus} />
    </div>
  );
}
