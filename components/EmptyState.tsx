import type { LucideIcon } from 'lucide-react';
import { Icon } from './Icon';
import './empty-state.scss';

interface EmptyStateProps {
  icon: LucideIcon;
  text: string;
  tone?: 'pass' | 'neutral';
}

export function EmptyState({ icon, text, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className={`empty-state__icon empty-state__icon--${tone}`}>
        <Icon icon={icon} />
      </span>
      <p className="empty-state__text">{text}</p>
    </div>
  );
}
