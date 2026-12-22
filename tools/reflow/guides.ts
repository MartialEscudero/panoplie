import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  overflow:
    '.banner {\n  max-width: 100%;\n}\n\n.content {\n  overflow-wrap: anywhere;\n}\n\nimg {\n  max-width: 100%;\n  height: auto;\n}',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`reflow.guides.${id}.${part}`));
}
