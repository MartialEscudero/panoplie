import { Compass, Globe, ImageOff, Newspaper } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { i18n } from '@/utils/i18n';
import type { Format, Network } from './formats';
import type { SharePreview } from './share';
import './network-card.scss';

interface CardImageProps {
  src: string | null;
  alt: string;
  className: string;
}

function CardImage({ src, alt, className }: CardImageProps) {
  const [failed, setFailed] = useState(false);
  if (src === null || failed) {
    return (
      <div className={`share-image share-image--empty ${className}`}>
        <Icon icon={ImageOff} />
        <span>
          {i18n.t(src === null ? 'sharePreview.cards.noImage' : 'sharePreview.cards.imageError')}
        </span>
      </div>
    );
  }
  // A plain img may send the host's cookies: crossorigin="anonymous" drops them but needs CORS headers most hosts lack.
  return (
    <img
      className={`share-image ${className}`}
      src={src}
      alt={alt || i18n.t('sharePreview.cards.imageAlt')}
      onError={() => setFailed(true)}
    />
  );
}

interface SiteIconProps {
  src: string | null;
  className: string;
  fallback?: ReactNode;
}

function SiteIcon({ src, className, fallback = null }: SiteIconProps) {
  const [failed, setFailed] = useState(false);
  return src === null || failed ? (
    fallback
  ) : (
    <img className={className} src={src} alt="" onError={() => setFailed(true)} />
  );
}

interface TextProps {
  className: string;
  text: string;
  lines: 1 | 2 | 3;
}

function Text({ className, text, lines }: TextProps) {
  return text === '' ? null : (
    <p className={`clamped-text clamped-text--${lines} ${className}`}>{text}</p>
  );
}

// The author of the post is only sketched: the preview is about the link card.
function Author({ square = false }: { square?: boolean }) {
  return (
    <div className="share-author" aria-hidden="true">
      <span
        className={
          square ? 'share-author__avatar share-author__avatar--square' : 'share-author__avatar'
        }
      />
      <span className="share-author__lines">
        <span className="share-author__line" />
        <span className="share-author__line share-author__line--short" />
      </span>
    </div>
  );
}

interface NetworkCardProps {
  network: Network;
  format: Format;
  dark: boolean;
  preview: SharePreview;
  themeColor: string;
}

export function NetworkCard({ network, format, dark, preview, themeColor }: NetworkCardProps) {
  const { x, domain, description } = preview;
  const title = preview.title || i18n.t('sharePreview.cards.noTitle');
  const siteName = preview.siteName || domain;
  const block = `${network}-card`;
  const root = dark ? `${block} ${block}--dark` : block;
  const image =
    format === 'none' ? null : (
      <CardImage
        key={preview.image}
        src={preview.image}
        alt={preview.imageAlt}
        className={`${block}__image ${block}__image--${format}`}
      />
    );

  switch (network) {
    case 'facebook':
      return (
        <div className={root}>
          <Author />
          <div className={`facebook-card__link facebook-card__link--${format}`}>
            {image}
            <div className="facebook-card__body">
              <Text className="facebook-card__domain" text={domain} lines={1} />
              <div className="facebook-card__texts">
                <Text className="facebook-card__title" text={title} lines={2} />
                <Text className="facebook-card__description" text={description} lines={1} />
              </div>
            </div>
          </div>
        </div>
      );
    case 'x': {
      const xTitle = x.title || i18n.t('sharePreview.cards.noTitle');
      const xImage = (
        <CardImage
          key={x.image}
          src={x.image}
          alt={x.imageAlt}
          className={`x-card__image x-card__image--${format}`}
        />
      );
      return (
        <div className={root}>
          <Author />
          {format === 'large' ? (
            <>
              <div className="x-card__link">
                {xImage}
                <Text className="x-card__overlay" text={xTitle} lines={1} />
              </div>
              <Text
                className="x-card__source"
                text={i18n.t('sharePreview.cards.from', [domain])}
                lines={1}
              />
            </>
          ) : (
            <div className="x-card__link x-card__link--row">
              {format === 'small' ? (
                xImage
              ) : (
                <span className="x-card__placeholder">
                  <Icon icon={Newspaper} />
                </span>
              )}
              <div className="x-card__body">
                <Text className="x-card__muted" text={domain} lines={1} />
                <Text className="x-card__title" text={xTitle} lines={1} />
                <Text className="x-card__muted" text={x.description} lines={2} />
              </div>
            </div>
          )}
        </div>
      );
    }
    case 'linkedin':
      return (
        <div className={root}>
          <Author />
          <div className={`linkedin-card__link linkedin-card__link--${format}`}>
            {image}
            <div className="linkedin-card__body">
              <Text className="linkedin-card__title" text={title} lines={2} />
              <Text className="linkedin-card__domain" text={domain} lines={1} />
            </div>
          </div>
        </div>
      );
    case 'bluesky':
      return (
        <div className={root}>
          <Author />
          <div className="bluesky-card__link">
            {image}
            <div className="bluesky-card__body">
              <Text className="bluesky-card__title" text={title} lines={3} />
              <Text className="bluesky-card__description" text={description} lines={2} />
            </div>
            <div className="bluesky-card__footer">
              <Globe className="bluesky-card__globe" aria-hidden="true" focusable="false" />
              <Text className="bluesky-card__domain" text={domain} lines={1} />
            </div>
          </div>
        </div>
      );
    case 'whatsapp':
      return (
        <div className={root}>
          <div className="whatsapp-card__bubble">
            <div className={`whatsapp-card__link whatsapp-card__link--${format}`}>
              {image}
              <div className="whatsapp-card__body">
                <Text className="whatsapp-card__title" text={title} lines={2} />
                <Text
                  className="whatsapp-card__muted"
                  text={description}
                  lines={format === 'large' ? 2 : 1}
                />
                <Text className="whatsapp-card__muted" text={domain} lines={1} />
              </div>
            </div>
            <Text className="whatsapp-card__address" text={preview.url} lines={2} />
          </div>
        </div>
      );
    case 'imessage':
      return (
        <div className={root}>
          <div className="imessage-card__bubble">
            {format === 'large' && image}
            <div className="imessage-card__footer">
              <div className="imessage-card__body">
                <Text className="imessage-card__title" text={title} lines={2} />
                <Text className="imessage-card__domain" text={domain} lines={1} />
              </div>
              {format !== 'large' && (
                <SiteIcon
                  key={preview.touchIcon}
                  src={format === 'small' ? preview.touchIcon : null}
                  className="imessage-card__icon"
                  fallback={
                    <span className="imessage-card__icon imessage-card__icon--empty">
                      <Icon icon={Compass} />
                    </span>
                  }
                />
              )}
            </div>
          </div>
        </div>
      );
    case 'telegram':
      return (
        <div className={root}>
          <div className="telegram-card__bubble">
            <Text className="telegram-card__address" text={preview.url} lines={2} />
            <div className={`telegram-card__link telegram-card__link--${format}`}>
              <div className="telegram-card__body">
                <Text className="telegram-card__site" text={siteName} lines={1} />
                <Text className="telegram-card__title" text={title} lines={2} />
                <Text className="telegram-card__description" text={description} lines={3} />
              </div>
              {image}
            </div>
          </div>
        </div>
      );
    case 'slack':
      return (
        <div className={root}>
          <Author square />
          <div className={`slack-card__link slack-card__link--${format}`}>
            <div className="slack-card__body">
              <div className="slack-card__site">
                <SiteIcon key={preview.icon} src={preview.icon} className="slack-card__icon" />
                <Text className="slack-card__name" text={siteName} lines={1} />
              </div>
              <Text className="slack-card__title" text={title} lines={2} />
              <Text className="slack-card__description" text={description} lines={3} />
            </div>
            {image}
          </div>
        </div>
      );
    case 'discord':
      return (
        <div className={root}>
          <Author />
          <div
            className={`discord-card__link discord-card__link--${format}`}
            style={themeColor ? { borderInlineStartColor: themeColor } : undefined}
          >
            <div className="discord-card__body">
              <Text className="discord-card__site" text={siteName} lines={1} />
              <Text className="discord-card__title" text={title} lines={2} />
              <Text className="discord-card__description" text={description} lines={3} />
            </div>
            {image}
          </div>
        </div>
      );
  }
}
