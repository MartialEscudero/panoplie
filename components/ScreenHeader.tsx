import { useEffect, useRef, type ReactNode } from 'react';
import { i18n } from '@/utils/i18n';
import { websiteFromLogoUrl } from '@/utils/support-links';
import { ChevronLeft } from 'lucide-react';
import { FullLogo, Icon } from './Icon';
import './screen-header.scss';
import { Tooltip } from './Tooltip';

interface ScreenHeaderProps {
  title: string;
  focusOnMount: boolean;
  onBack?: () => void;
  children?: ReactNode;
}

export function ScreenHeader({ title, focusOnMount, onBack, children }: ScreenHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  const isSubscreen = onBack !== undefined;

  useEffect(() => {
    document.title = isSubscreen ? `${title} - ${i18n.t('extName')}` : title;
  }, [title, isSubscreen]);

  // Not tied to onBack: a new function on each render of the app would move the focus again.
  useEffect(() => {
    if (focusOnMount) {
      titleRef.current?.focus();
    }
  }, [title, focusOnMount]);

  return (
    <header className="screen-header">
      {onBack && (
        <Tooltip label={i18n.t('nav.back')}>
          <button
            className="button button--icon button--quiet screen-header__button"
            type="button"
            aria-label={i18n.t('nav.back')}
            onClick={onBack}
          >
            <Icon icon={ChevronLeft} />
          </button>
        </Tooltip>
      )}
      <h1 className="screen-header__title" ref={titleRef} tabIndex={-1}>
        {isSubscreen ? (
          title
        ) : (
          <Tooltip label="panoplie.app">
            <a
              className="screen-header__home-link"
              href={websiteFromLogoUrl}
              target="_blank"
              rel="noreferrer"
            >
              <FullLogo />
              <span className="visually-hidden"> - panoplie.app {i18n.t('common.newTab')}</span>
            </a>
          </Tooltip>
        )}
      </h1>
      {children}
    </header>
  );
}
