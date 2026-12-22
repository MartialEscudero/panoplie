export const fillableSelector = 'input, select, textarea';

// Kept in the world of the extension: a position in the page changes as soon as a field appears.
interface KnownElements {
  last: number;
  ids: Map<Element, number>;
}

export interface EmptyField {
  id: number;
  // Id of its form, or null outside any form.
  form: number | null;
  // "select", "textarea", or the type of the input.
  type: string;
  label: string;
  // Text of the box itself, when the label is the one of its group.
  choice: string;
  // Everything that tells what the field expects: name, id, label, placeholder.
  hint: string;
  autocomplete: string;
  inputMode: string;
  min: string;
  max: string;
  step: string;
  minLength: number;
  maxLength: number;
  options: { value: string; text: string }[];
}

export interface PageForms {
  forms: { id: number; name: string }[];
  fields: EmptyField[];
  // The fields that already have a value.
  kept: { id: number; form: number | null }[];
  // Every field of the page, in its order.
  order: number[];
}

// Injected into the page: no imports and no outer variables.
export function collectEmptyFields(selector: string): PageForms {
  const ignored = ['hidden', 'submit', 'reset', 'button', 'image', 'file'];
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();
  const extension = globalThis as unknown as { panoplieFields?: KnownElements };
  const known: KnownElements = { last: extension.panoplieFields?.last ?? 0, ids: new Map() };
  const idOf = (element: Element): number => {
    const id =
      known.ids.get(element) ?? extension.panoplieFields?.ids.get(element) ?? (known.last += 1);
    known.ids.set(element, id);
    return id;
  };
  const forms = [...document.forms].map((form) => ({ id: idOf(form), form }));
  const elements = [...document.querySelectorAll(selector)];
  const order = elements.map(idOf);
  const namesOf = (element: Element): string => {
    const ids = clean(element.getAttribute('aria-labelledby')).split(' ');
    return clean(
      ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ') ||
        element.getAttribute('aria-label'),
    );
  };
  // A label can hold its field: the options of a list are not part of its name.
  const labelText = (label: HTMLLabelElement): string => {
    const copy = label.cloneNode(true) as HTMLLabelElement;
    copy.querySelectorAll('select, textarea').forEach((inside) => inside.remove());
    return copy.textContent;
  };
  const formName = (form: HTMLFormElement): string =>
    namesOf(form) ||
    clean(form.querySelector('legend, h1, h2, h3, h4, h5, h6')?.textContent) ||
    clean(form.querySelector('button[type="submit"], button:not([type])')?.textContent) ||
    clean(form.querySelector<HTMLInputElement>('input[type="submit"]')?.value);
  const fields: EmptyField[] = [];
  const kept: PageForms['kept'] = [];
  const groups = new Set<string>();

  elements.forEach((element) => {
    const id = idOf(element);
    const field = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    const input = field instanceof HTMLInputElement ? field : null;
    const type = input?.type ?? field.tagName.toLowerCase();
    if (
      ignored.includes(type) ||
      field.matches(':disabled, [readonly]') ||
      !field.checkVisibility({ visibilityProperty: true }) ||
      // Hidden from people on purpose: a trap for robots, where any value refuses the form.
      (field.closest('[aria-hidden="true"]') !== null && type !== 'checkbox' && type !== 'radio')
    ) {
      return;
    }
    const form = field.form === null ? null : idOf(field.form);
    if (input !== null && (type === 'checkbox' || type === 'radio')) {
      const group = [
        ...document.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`),
      ].filter(
        (other) =>
          other === input ||
          (input.name !== '' && other.name === input.name && other.form === input.form),
      );
      const key = `${type} ${form} ${input.name || id}`;
      // A switch often saves a setting at once, and a box outside a form often filters a list.
      const acts =
        type === 'checkbox' &&
        (input.getAttribute('role') === 'switch' || (form === null && !input.required));
      if (acts || groups.has(key)) {
        return;
      }
      groups.add(key);
      if (group.some((other) => other.checked)) {
        kept.push({ id, form });
        return;
      }
    } else if (field.value !== '') {
      kept.push({ id, form });
      return;
    }
    const label = clean(namesOf(field) || [...(field.labels ?? [])].map(labelText).join(' '));
    const groupName =
      type === 'radio'
        ? clean(field.closest('fieldset')?.querySelector('legend')?.textContent) || field.name
        : '';
    const placeholder = clean(field.getAttribute('placeholder'));
    fields.push({
      id,
      form,
      type,
      label: (groupName || label || placeholder || field.name || field.id).slice(0, 80),
      choice: groupName === '' ? '' : label,
      hint: [field.name, field.id, label, placeholder].join(' '),
      autocomplete: field.autocomplete,
      inputMode: field.inputMode,
      min: input?.min ?? '',
      max: input?.max ?? '',
      step: input?.step ?? '',
      minLength: 'minLength' in field ? field.minLength : -1,
      maxLength: 'maxLength' in field ? field.maxLength : -1,
      options:
        field instanceof HTMLSelectElement
          ? [...field.options]
              .filter((option) => !option.disabled && option.value !== '')
              .map((option) => ({ value: option.value, text: clean(option.text) }))
          : [],
    });
  });
  extension.panoplieFields = known;
  return {
    forms: forms.map(({ id, form }) => ({ id, name: formName(form).slice(0, 80) })),
    fields,
    kept,
    order,
  };
}

export interface PlannedValue {
  id: number;
  form: number | null;
  type: string;
  label: string;
  // True for a box to check. Never null: Chrome drops it on the way to the page.
  value: string | true;
  // The value as people read it in the page: the text of an option rather than its code.
  shown: string;
}

export interface FilledField {
  id: number;
  // What the field holds in the end: some pages rewrite or refuse what they receive.
  value: string | true;
  accepted: boolean;
  // Why the page does not accept the value, in the words of the browser or of the page.
  reason: string;
}

// Injected into the page: no imports and no outer variables.
export function fillFields(values: Pick<PlannedValue, 'id' | 'value'>[]): FilledField[] {
  type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const { panoplieFields } = globalThis as unknown as { panoplieFields?: KnownElements };
  const elements = new Map([...(panoplieFields?.ids ?? [])].map(([element, id]) => [id, element]));
  const written = values.flatMap(({ id, value }) => {
    const field = elements.get(id) as Field | undefined;
    if (field === undefined || !field.isConnected) {
      return [];
    }
    if (value === true) {
      field.click();
    } else {
      field.value = value;
      // What a page listens to after a real typing, without moving the focus.
      for (const type of ['input', 'change', 'blur', 'focusout']) {
        field.dispatchEvent(new Event(type, { bubbles: type !== 'blur' }));
      }
    }
    return [{ id, value, field }];
  });
  // Checked once everything is written: a field can depend on another, such as a repeated password.
  return written.map(({ id, value, field }) => {
    const holds = value === true ? (field as HTMLInputElement).checked : field.value !== '';
    return {
      id,
      value: value === true ? true : field.value,
      accepted: holds && field.validity.valid,
      reason: field.validationMessage,
    };
  });
}

// Injected into the page: no imports and no outer variables. What the user changed since is left as it is.
export function clearFields(values: Pick<FilledField, 'id' | 'value'>[]): number[] {
  const { panoplieFields } = globalThis as unknown as { panoplieFields?: KnownElements };
  const elements = new Map([...(panoplieFields?.ids ?? [])].map(([element, id]) => [id, element]));
  const unsure: number[] = [];
  // Last filled first: emptying a country can take away the region that came with it.
  for (const { id, value } of [...values].reverse()) {
    const field = elements.get(id) as
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | undefined;
    if (field instanceof HTMLInputElement && value === true) {
      if (!field.checked) {
        continue;
      }
      if (field.type === 'checkbox') {
        // React only listens to the clicks on a box.
        field.click();
        if (field.checked) {
          unsure.push(id);
        }
        continue;
      }
      // No click can empty a group of radio buttons: a page that keeps its own state does not see it.
      field.checked = false;
      unsure.push(id);
    } else if (field !== undefined && value !== '' && field.value === value) {
      field.value = '';
    } else {
      continue;
    }
    for (const type of ['input', 'change']) {
      field.dispatchEvent(new Event(type, { bubbles: true }));
    }
  }
  return unsure;
}
