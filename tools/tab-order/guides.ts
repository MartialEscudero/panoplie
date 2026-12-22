import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  positiveTabindex: '<a href="/help">Help</a>\n<button type="button">Search</button>',
  ariaHidden: '<div inert>\n  <button type="button">Hidden menu item</button>\n</div>',
  invisible:
    '.skip-link {\n  position: absolute;\n  transform: translateY(-120%);\n}\n\n.skip-link:focus {\n  transform: none;\n}',
  noName:
    '<button type="button" aria-label="Close">\n  <svg aria-hidden="true" focusable="false">...</svg>\n</button>',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`tabOrder.guides.${id}.${part}`));
}
