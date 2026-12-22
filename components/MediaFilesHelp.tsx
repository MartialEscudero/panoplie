import { ExternalLink } from 'lucide-react';
import { i18n } from '@/utils/i18n';
import { Icon } from './Icon';
import { StatusIcon } from './StatusIcon';
import './media-files-help.scss';

// The images of the computer need one more agreement, given on a page of the browser.
export function MediaFilesHelp({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="media-files-help">
      <StatusIcon status="warn" />
      <div className="media-files-help__content">
        <p className="media-files-help__text">
          {i18n.t(import.meta.env.FIREFOX ? 'mediaBadge.filesFirefox' : 'mediaBadge.files')}
        </p>
        {!import.meta.env.FIREFOX && (
          <button type="button" className="button" onClick={onOpen}>
            <Icon icon={ExternalLink} small />
            {i18n.t('mediaBadge.openExtension')}
            <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
