import type { RawField } from './collect';

export const fieldStatuses = ['fail', 'warn', 'pass'] as const;
export type FieldStatus = (typeof fieldStatuses)[number];

export type FieldIssue =
  | 'noName'
  | 'brokenReference'
  | 'placeholderOnly'
  | 'titleOnly'
  | 'missingAutocomplete'
  | 'invalidAutocomplete'
  | 'ungrouped';

export const failingIssues = new Set<FieldIssue>(['noName', 'brokenReference']);

export interface AnalyzedField extends RawField {
  name: string;
  issues: FieldIssue[];
  status: FieldStatus;
}

// HTML autofill field names: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill
const autofillNames = new Set(
  (
    'name honorific-prefix given-name additional-name family-name honorific-suffix nickname username ' +
    'new-password current-password one-time-code organization-title organization street-address ' +
    'address-line1 address-line2 address-line3 address-level4 address-level3 address-level2 ' +
    'address-level1 country country-name postal-code cc-name cc-given-name cc-additional-name ' +
    'cc-family-name cc-number cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency ' +
    'transaction-amount language bday bday-day bday-month bday-year sex url photo tel ' +
    'tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix ' +
    'tel-extension email impp'
  ).split(' '),
);
const contactKinds = new Set(['home', 'work', 'mobile', 'fax', 'pager']);
const contactNames = new Set(
  (
    'tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix ' +
    'tel-extension email impp'
  ).split(' '),
);

// Words in a field name or id that point to data about the user (WCAG 1.3.5).
const personalWords = new Set(
  (
    'email mail courriel correo phone tel telephone telefono mobile portable firstname lastname ' +
    'givenname familyname fullname name surname prenom nom nombre apellido vorname nachname ' +
    'address adresse direccion endereco street rue strasse zip zipcode postal postcode plz cp ' +
    'city ville ciudad cidade stadt ort country pays pais land birthday bday birthdate naissance ' +
    'organization organisation company societe empresa firma username login'
  ).split(' '),
);
const autocompleteTypes = new Set([
  'text',
  'email',
  'tel',
  'url',
  'date',
  'number',
  'select',
  'textarea',
]);

function words(hint: string): string[] {
  return hint
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '');
}

export function isValidAutocomplete(value: string): boolean {
  if (value === 'on' || value === 'off') {
    return true;
  }
  const tokens = value.split(' ').filter((token) => token !== '');
  if (tokens.at(-1) === 'webauthn') {
    tokens.pop();
  }
  const field = tokens.pop();
  if (field === undefined || !autofillNames.has(field)) {
    return false;
  }
  // HTML fixes the order: a section, shipping or billing, then a contact kind before a phone, email or impp.
  if (contactKinds.has(tokens.at(-1) ?? '')) {
    if (!contactNames.has(field)) {
      return false;
    }
    tokens.pop();
  }
  if (tokens.at(-1) === 'shipping' || tokens.at(-1) === 'billing') {
    tokens.pop();
  }
  if (tokens[0]?.startsWith('section-')) {
    tokens.shift();
  }
  return tokens.length === 0;
}

function asksPersonalData(field: RawField): boolean {
  return (
    field.type === 'email' ||
    field.type === 'tel' ||
    (autocompleteTypes.has(field.type) && words(field.hint).some((word) => personalWords.has(word)))
  );
}

function fieldIssues(field: RawField, groupSizes: Map<string, number>): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const named = field.label !== '' || field.ariaLabel !== '' || field.labelledBy !== '';
  if (!named) {
    issues.push(
      field.placeholder !== '' ? 'placeholderOnly' : field.title !== '' ? 'titleOnly' : 'noName',
    );
  }
  if (field.missingReferences.length > 0) {
    issues.push('brokenReference');
  }
  if (
    field.autocomplete !== null &&
    field.autocomplete !== '' &&
    !isValidAutocomplete(field.autocomplete)
  ) {
    issues.push('invalidAutocomplete');
  } else if (!field.autocomplete && asksPersonalData(field)) {
    issues.push('missingAutocomplete');
  }
  if (field.type === 'radio' && (groupSizes.get(field.group) ?? 0) > 1 && !field.inNamedGroup) {
    issues.push('ungrouped');
  }
  return issues;
}

export function analyzeFields(raw: RawField[]): AnalyzedField[] {
  const rendered = raw.filter((field) => field.rendered);
  const groupSizes = new Map<string, number>();
  rendered
    .filter((field) => field.type === 'radio' && field.group !== '')
    .forEach((field) => groupSizes.set(field.group, (groupSizes.get(field.group) ?? 0) + 1));
  return rendered.map((field) => {
    const issues = fieldIssues(field, groupSizes);
    const status: FieldStatus = issues.some((issue) => failingIssues.has(issue))
      ? 'fail'
      : issues.length > 0
        ? 'warn'
        : 'pass';
    const name =
      field.label || field.ariaLabel || field.labelledBy || field.title || field.placeholder;
    return { ...field, name, issues, status };
  });
}

export function countFields(fields: AnalyzedField[]): Record<FieldStatus, number> {
  const counts = { fail: 0, warn: 0, pass: 0 };
  fields.forEach((field) => (counts[field.status] += 1));
  return counts;
}
