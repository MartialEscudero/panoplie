import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  clipped: '.badge {\n  min-height: 1.25rem;\n  overflow: visible;\n}',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`textSpacing.guides.${id}.${part}`));
}
