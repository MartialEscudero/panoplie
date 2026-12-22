import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  skip: '<h2>Products</h2>\n<h3>Chairs</h3>\n<h4>Office chairs</h4>',
  empty: '<h2>Opening hours</h2>',
  hidden:
    '<h2 class="visually-hidden">Filters</h2>\n\n.visually-hidden {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  overflow: hidden;\n  clip-path: inset(50%);\n  white-space: nowrap;\n}',
  noH1: '<main>\n  <h1>Order tracking</h1>\n  ...\n</main>',
  multipleH1: '<h1>Blog</h1>\n<h2>Latest articles</h2>',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`headingMap.guides.${id}.${part}`));
}
