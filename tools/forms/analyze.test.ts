import { describe, expect, it } from 'vitest';
import { analyzeFields, isValidAutocomplete } from './analyze';
import type { RawField } from './collect';

function field(change: Partial<RawField>): RawField {
  return {
    domIndex: 0,
    tag: 'input',
    type: 'text',
    label: 'Label',
    ariaLabel: '',
    labelledBy: '',
    missingReferences: [],
    title: '',
    placeholder: '',
    autocomplete: null,
    hint: '',
    group: '',
    inNamedGroup: false,
    rendered: true,
    ...change,
  };
}

function issues(raw: RawField[]): string[][] {
  return analyzeFields(raw).map((result) => result.issues);
}

describe('analyzeFields', () => {
  it('accepts a labelled field', () => {
    expect(analyzeFields([field({})])[0]?.status).toBe('pass');
  });

  it('fails a field with no name and warns on a placeholder or a title alone', () => {
    expect(
      issues([
        field({ label: '' }),
        field({ label: '', placeholder: 'Search' }),
        field({ label: '', title: 'Search' }),
      ]),
    ).toEqual([['noName'], ['placeholderOnly'], ['titleOnly']]);
  });

  it('fails a reference to a missing element', () => {
    const [result] = analyzeFields([field({ missingReferences: ['help'] })]);
    expect(result?.issues).toEqual(['brokenReference']);
    expect(result?.status).toBe('fail');
  });

  it('asks for autocomplete on fields about the user', () => {
    expect(
      issues([
        field({ type: 'email' }),
        field({ hint: 'user_firstName' }),
        field({ hint: 'search-query' }),
        field({ hint: 'email', autocomplete: 'email' }),
      ]),
    ).toEqual([['missingAutocomplete'], ['missingAutocomplete'], [], []]);
  });

  it('warns on radio buttons outside a named group', () => {
    expect(
      issues([
        field({ type: 'radio', group: 'size' }),
        field({ type: 'radio', group: 'size', inNamedGroup: true }),
        field({ type: 'radio', group: 'size', inNamedGroup: true }),
      ]),
    ).toEqual([['ungrouped'], [], []]);
  });

  it('leaves out fields that are not displayed', () => {
    expect(analyzeFields([field({ rendered: false })])).toEqual([]);
  });
});

describe('isValidAutocomplete', () => {
  it('accepts field names with sections and modifiers', () => {
    expect(isValidAutocomplete('off')).toBe(true);
    expect(isValidAutocomplete('section-a shipping postal-code')).toBe(true);
    expect(isValidAutocomplete('work email webauthn')).toBe(true);
    expect(isValidAutocomplete('section-a billing mobile tel')).toBe(true);
  });

  it('rejects unknown values', () => {
    expect(isValidAutocomplete('nope')).toBe(false);
    expect(isValidAutocomplete('email shipping')).toBe(false);
    expect(isValidAutocomplete('work name')).toBe(false);
    expect(isValidAutocomplete('billing section-a email')).toBe(false);
    expect(isValidAutocomplete('webauthn email')).toBe(false);
  });
});
