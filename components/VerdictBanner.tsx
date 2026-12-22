import type { ReactNode } from 'react';
import { Icon, statusIcons } from './Icon';
import './verdict-banner.scss';

interface VerdictBannerProps {
  status: 'pass' | 'warn' | 'fail';
  title: string;
  children?: ReactNode;
}

// The headline of an audit; the icon repeats the status so that color is not the only cue.
export function VerdictBanner({ status, title, children }: VerdictBannerProps) {
  return (
    <div className={`verdict-banner verdict-banner--${status}`}>
      <span className="verdict-banner__icon">
        <Icon icon={statusIcons[status]} />
      </span>
      <div className="verdict-banner__text">
        <p className="verdict-banner__title">{title}</p>
        {children}
      </div>
    </div>
  );
}
