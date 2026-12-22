import { ImageIcon } from 'lucide-react';
import { browser } from 'wxt/browser';
import { Icon } from '@/components/Icon';
import { MediaBadgeSwitch } from '@/components/MediaBadgeSwitch';
import { i18n } from '@/utils/i18n';
import { MapProviderSetting } from './MapProviderSetting';
import './media-info-tool.scss';

export function MediaInfoTool() {
  return (
    <div className="media-info-tool">
      <div className="media-info-tool__main">
        <MediaBadgeSwitch
          badge="info"
          label={i18n.t('mediaInfo.label')}
          help={i18n.t('mediaInfo.help')}
        />
        <a
          className="media-info-tool__example"
          href={browser.runtime.getURL('/media-example.html')}
          target="_blank"
          rel="noreferrer"
        >
          <Icon icon={ImageIcon} small />
          {i18n.t('mediaInfo.example')}
          <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
        </a>
      </div>
      <MapProviderSetting />
    </div>
  );
}
