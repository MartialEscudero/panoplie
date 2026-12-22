import { useState } from 'react';
import { i18n } from '@/utils/i18n';
import { supportCardHidden } from '@/utils/preferences';
import { storeReviewUrl } from '@/utils/support-links';
import { errorMessage } from '@/utils/error-message';
import { Star, X } from 'lucide-react';
import { ErrorText } from './ErrorText';
import { Icon } from './Icon';
import './support-card.scss';
import { Tooltip } from './Tooltip';

export function SupportCard() {
  const [error, setError] = useState<string | null>(null);
  const reviewUrl = storeReviewUrl(import.meta.env.BROWSER);

  function hide(): void {
    supportCardHidden.setValue(true).then(
      // The card and its focused button go away: the focus goes back to the screen title.
      () => document.querySelector<HTMLElement>('h1')?.focus(),
      (reason: unknown) => setError(i18n.t('support.hideError', [errorMessage(reason)])),
    );
  }

  return (
    <aside className="support-card" aria-labelledby="support-card-title">
      <h2 id="support-card-title" className="support-card__title">
        {i18n.t('support.cardTitle')}
      </h2>
      <p className="support-card__text">{i18n.t('support.cardText')}</p>
      <div className="support-card__actions">
        {reviewUrl === null ? (
          <>
            <button className="button" type="button" disabled>
              <Icon icon={Star} small />
              {i18n.t('support.rate')}
            </button>
            <span className="support-card__text">{i18n.t('support.rateSoon')}</span>
          </>
        ) : (
          <a className="button" href={reviewUrl} target="_blank" rel="noreferrer">
            <Icon icon={Star} small />
            {i18n.t('support.rate')}
            <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
          </a>
        )}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <Tooltip label={i18n.t('support.hide')}>
        <button
          className="button button--icon button--quiet support-card__close"
          type="button"
          aria-label={i18n.t('support.hide')}
          onClick={hide}
        >
          <Icon icon={X} small />
        </button>
      </Tooltip>
    </aside>
  );
}
