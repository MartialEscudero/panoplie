import { i18n } from '@/utils/i18n';
import type { Finding } from './analyze';

export function findingText(item: Finding): string {
  switch (item.arity) {
    case 0:
      return i18n.t(`httpHeaders.findings.${item.code}`);
    case 1:
      return i18n.t(`httpHeaders.findings.${item.code}`, item.values);
  }
}
