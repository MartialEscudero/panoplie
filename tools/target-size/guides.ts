import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  tooSmall: '.toolbar__button {\n  min-width: 24px;\n  min-height: 24px;\n}',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`targetSize.guides.${id}.${part}`));
}
