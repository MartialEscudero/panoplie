import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  fail: '.note {\n  color: #767676;\n  background: #ffffff;\n}',
  unknown: '.hero__title {\n  background: rgb(0 0 0 / 70%);\n  color: #ffffff;\n}',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`contrast.guides.${id}.${part}`));
}
