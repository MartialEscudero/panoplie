import { X } from 'lucide-react';
import { closeSurface } from '@/utils/display-mode';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';

interface ClosePanelButtonProps {
  overDialog?: boolean;
  onError: (message: string) => void;
}

export function ClosePanelButton({ overDialog = false, onError }: ClosePanelButtonProps) {
  const label = i18n.t('displaySwitch.close');

  function close(): void {
    closeSurface('sidepanel').catch((error: unknown) =>
      onError(i18n.t('displaySwitch.closeError', [errorMessage(error)])),
    );
  }

  const button = (
    <button
      className={`button button--icon button--quiet screen-header__button${overDialog ? ' screen-header__button--over-dialog' : ''}`}
      type="button"
      aria-label={label}
      title={overDialog ? label : undefined}
      onClick={close}
    >
      <Icon icon={X} />
    </button>
  );

  // The tooltip opens at the end of the page, which a modal dialog covers.
  return overDialog ? button : <Tooltip label={label}>{button}</Tooltip>;
}
