import { Minus, type LucideIcon } from 'lucide-react';
import { Icon, statusIcons } from './Icon';
import type { Tone } from './StatCounters';
import './status-icon.scss';

const toneIcons: Record<Tone, LucideIcon> = { ...statusIcons, neutral: Minus };

interface StatusIconProps {
  status: Tone;
  icon?: LucideIcon;
}

export function StatusIcon({ status, icon = toneIcons[status] }: StatusIconProps) {
  return (
    <span className={`status-icon status-icon--${status}`}>
      <Icon icon={icon} small />
    </span>
  );
}
