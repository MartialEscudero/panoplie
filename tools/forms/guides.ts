import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  noName: '<label for="email">Email</label>\n<input id="email" type="email" autocomplete="email">',
  brokenReference:
    '<input id="password" type="password" aria-describedby="password-help">\n<p id="password-help">At least 12 characters.</p>',
  placeholderOnly: '<label for="city">City</label>\n<input id="city" placeholder="e.g. Lyon">',
  titleOnly: '<label for="search">Search the site</label>\n<input id="search" type="search">',
  missingAutocomplete:
    '<input id="given-name" autocomplete="given-name">\n<input id="phone" type="tel" autocomplete="tel">',
  invalidAutocomplete: '<input type="tel" autocomplete="tel">',
  ungrouped:
    '<fieldset>\n  <legend>Size</legend>\n  <label><input type="radio" name="size" value="s"> S</label>\n  <label><input type="radio" name="size" value="m"> M</label>\n</fieldset>',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`forms.guides.${id}.${part}`));
}
