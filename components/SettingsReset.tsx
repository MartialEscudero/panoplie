import { RotateCcw } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { resetPanoplie } from '@/utils/reset';
import { Icon } from './Icon';
import { StatusText, type Status } from './StatusText';
import './settings-reset.scss';

export function SettingsReset() {
  const [confirms, setConfirms] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  // The second click of a double click must not confirm what was never read.
  function click(event: MouseEvent): void {
    if (!confirms) {
      setConfirms(true);
    } else if (event.detail < 2) {
      reset();
    }
  }

  function reset(): void {
    // A fresh start shows the welcome screen again, in the language of the browser.
    resetPanoplie().then(
      () => window.location.reload(),
      (error: unknown) =>
        setStatus({
          isError: true,
          message: i18n.t('settings.reset.error', [errorMessage(error)]),
        }),
    );
  }

  return (
    <div className="settings-reset">
      <p className="settings-reset__help">{i18n.t('settings.reset.help')}</p>
      <button
        className="button settings-reset__button"
        type="button"
        onBlur={() => setConfirms(false)}
        onClick={click}
      >
        <Icon icon={RotateCcw} small />
        <span aria-live="polite">
          {i18n.t(confirms ? 'settings.reset.confirm' : 'settings.reset.action')}
        </span>
      </button>
      <StatusText status={status} />
    </div>
  );
}
