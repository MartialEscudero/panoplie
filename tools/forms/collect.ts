export const fieldSelector =
  'input:not([type="hidden" i], [type="submit" i], [type="reset" i], [type="button" i], [type="image" i]), select, textarea';

export interface RawField {
  domIndex: number;
  tag: string;
  type: string;
  label: string;
  ariaLabel: string;
  labelledBy: string;
  missingReferences: string[];
  title: string;
  placeholder: string;
  autocomplete: string | null;
  hint: string;
  group: string;
  inNamedGroup: boolean;
  rendered: boolean;
}

// Injected into the page: no imports and no outer variables.
export function collectFields(selector: string): RawField[] {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const idList = (value: string | null): string[] =>
    clean(value)
      .split(' ')
      .filter((id) => id !== '');
  const textOf = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('input, select, textarea').forEach((control) => control.remove());
    return clean(copy.textContent);
  };
  const groupName = (element: Element): string => {
    const group = element.closest('fieldset, [role="radiogroup"], [role="group"]');
    if (group === null) {
      return '';
    }
    if (group instanceof HTMLFieldSetElement) {
      const legend = group.querySelector(':scope > legend');
      return legend === null ? '' : clean(legend.textContent);
    }
    const labelledBy = idList(group.getAttribute('aria-labelledby'))
      .map((id) => clean(document.getElementById(id)?.textContent))
      .join(' ');
    return clean(labelledBy || group.getAttribute('aria-label'));
  };
  const fields: RawField[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    const field = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    const rect = field.getBoundingClientRect();
    const references = [
      ...idList(field.getAttribute('aria-labelledby')),
      ...idList(field.getAttribute('aria-describedby')),
    ];
    const type = field instanceof HTMLInputElement ? field.type : field.tagName.toLowerCase();
    fields.push({
      domIndex,
      tag: field.tagName.toLowerCase(),
      type,
      label: Array.from(field.labels ?? [])
        .map(textOf)
        .join(' ')
        .trim(),
      ariaLabel: clean(field.getAttribute('aria-label')),
      labelledBy: idList(field.getAttribute('aria-labelledby'))
        .map((id) => clean(document.getElementById(id)?.textContent))
        .join(' ')
        .trim(),
      missingReferences: references.filter((id) => document.getElementById(id) === null),
      title: clean(field.getAttribute('title')),
      placeholder: clean(field.getAttribute('placeholder')),
      autocomplete: field.hasAttribute('autocomplete')
        ? clean(field.getAttribute('autocomplete')).toLowerCase()
        : null,
      hint: `${field.getAttribute('name') ?? ''} ${field.id}`,
      group: type === 'radio' || type === 'checkbox' ? (field.getAttribute('name') ?? '') : '',
      inNamedGroup: groupName(field) !== '',
      rendered:
        rect.width > 0 && rect.height > 0 && getComputedStyle(field).visibility !== 'hidden',
    });
  });
  return fields;
}
