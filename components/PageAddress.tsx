import { Globe } from 'lucide-react';
import { Icon } from './Icon';
import './page-address.scss';

export function PageAddress({ url }: { url: string }) {
  return (
    <p className="page-address">
      <Icon icon={Globe} small />
      <span className="page-address__text">{url}</span>
    </p>
  );
}
