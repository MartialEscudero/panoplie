import type { ReactNode } from 'react';
import './page-value.scss';

interface PageValueProps {
  absent?: boolean;
  selected?: boolean;
  children: ReactNode;
}

// A text read in the page, set apart from what Panoplie says about it.
export function PageValue({ absent = false, selected = false, children }: PageValueProps) {
  const modifier = absent ? 'absent' : selected ? 'selected' : null;
  return (
    <span className={modifier ? `page-value page-value--${modifier}` : 'page-value'}>
      {children}
    </span>
  );
}
