import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  noMain: '<header>...</header>\n<main id="content">...</main>\n<footer>...</footer>',
  multiple:
    '<body>\n  <header>...</header>\n  <main>\n    <article>\n      <header>...</header>\n    </article>\n  </main>\n  <footer>...</footer>\n</body>',
  outside:
    '<body>\n  <header>...</header>\n  <main>\n    <p>Every visible text sits in a landmark.</p>\n  </main>\n  <footer>...</footer>\n</body>',
  unnamed: '<nav aria-label="Main">...</nav>\n<nav aria-label="Breadcrumb">...</nav>',
  sameName: '<nav aria-label="Main">...</nav>\n<nav aria-label="Footer links">...</nav>',
  nested: '<body>\n  <header>...</header>\n  <main>...</main>\n  <footer>...</footer>\n</body>',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`landmarks.guides.${id}.${part}`));
}
