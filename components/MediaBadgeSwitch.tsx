import { i18n } from '@/utils/i18n';
import type { MediaBadge } from '@/utils/media-badges';
import { useMediaBadges } from '@/utils/use-media-badges';
import { ErrorText } from './ErrorText';
import { MediaFilesHelp } from './MediaFilesHelp';
import { Switch } from './Switch';

interface MediaBadgeSwitchProps {
  badge: MediaBadge;
  label: string;
  help: string;
}

// Turns on one of the buttons Panoplie adds to an image opened alone in a tab.
export function MediaBadgeSwitch({ badge, label, help }: MediaBadgeSwitchProps) {
  const { states, filesAllowed, error, change, openExtensionPage } = useMediaBadges();

  return (
    <>
      <div className="switch-group">
        {states !== null && (
          <Switch
            id={`media-badge-${badge}`}
            label={label}
            checked={states[badge]}
            grouped
            onChange={(enabled) => change({ [badge]: enabled })}
          />
        )}
        <div className="switch-group__help">
          <p className="switch-group__text">{help}</p>
          <p className="switch-group__text">{i18n.t('mediaBadge.permission')}</p>
          <p className="switch-group__text">{i18n.t('mediaBadge.reload')}</p>
        </div>
      </div>
      {states?.[badge] && !filesAllowed && <MediaFilesHelp onOpen={openExtensionPage} />}
      {error !== null && <ErrorText>{error}</ErrorText>}
    </>
  );
}
