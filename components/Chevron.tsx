import { ChevronRight } from 'lucide-react';
import { Icon } from './Icon';
import './chevron.scss';

// The arrow of a <summary>: the native marker looks different in every browser.
export function Chevron({ open }: { open: boolean }) {
  return (
    <span className={open ? 'chevron chevron--open' : 'chevron'}>
      <Icon icon={ChevronRight} small />
    </span>
  );
}
