import { i18n } from '@/utils/i18n';
import { authorUrl, websiteFromAboutUrl } from '@/utils/support-links';
import './credit.scss';

export function Credit() {
  return (
    <p className="credit">
      <a className="credit__link" href={websiteFromAboutUrl} target="_blank" rel="noreferrer">
        panoplie.app
        <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
      </a>{' '}
      {i18n.t('settings.about.by')}{' '}
      <a className="credit__link" href={authorUrl} target="_blank" rel="noreferrer">
        Martial Escudero
        <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
      </a>
    </p>
  );
}
