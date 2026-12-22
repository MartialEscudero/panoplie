import { i18n } from '@/utils/i18n';
import { hasFormat, naturalFormat, networks, type Format } from './formats';
import { NetworkCard } from './NetworkCard';
import { imageInfo, type SharePreview } from './share';
import type { ImageState } from './use-image-info';
import './share-cards.scss';

interface ShareCardsProps {
  preview: SharePreview;
  image: ImageState;
  lang: string;
  themeColor: string;
  format?: Format | 'auto';
  dark?: boolean;
}

export function ShareCards({
  preview,
  image,
  lang,
  themeColor,
  format = 'auto',
  dark = false,
}: ShareCardsProps) {
  const size = imageInfo(image);

  return (
    <div className="share-cards">
      {networks.map((network) => {
        const shown = format === 'auto' ? naturalFormat(network, preview, size) : format;
        const name = i18n.t(`sharePreview.cards.${network}`);
        return (
          <article
            key={network}
            className="share-cards__item"
            aria-labelledby={`share-card-${network}`}
          >
            <div className="share-cards__header">
              <h3 id={`share-card-${network}`} className="share-cards__name">
                {name}
              </h3>
              {format === 'auto' && (
                <p className="share-cards__format">
                  {i18n.t(`sharePreview.cards.format.${shown}`)}
                </p>
              )}
            </div>
            {hasFormat(network, shown) ? (
              <div className="share-cards__surface" lang={lang || undefined}>
                <NetworkCard
                  network={network}
                  format={shown}
                  dark={dark}
                  preview={preview}
                  themeColor={themeColor}
                />
              </div>
            ) : (
              <p className="share-cards__note">
                {i18n.t('sharePreview.cards.unavailable', [name])}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
