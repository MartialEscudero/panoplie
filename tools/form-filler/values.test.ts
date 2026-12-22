import { describe, expect, it } from 'vitest';
import type { EmptyField } from './collect';
import { personas, pickPersona } from './personas';
import { planValues, testPassword } from './values';

const today = new Date('2026-12-22T09:00:00Z');
const first = () => 0;

function field(changes: Partial<EmptyField>): EmptyField {
  return {
    id: 0,
    form: 0,
    type: 'text',
    label: '',
    choice: '',
    hint: '',
    autocomplete: '',
    inputMode: '',
    min: '',
    max: '',
    step: '',
    minLength: -1,
    maxLength: -1,
    options: [],
    ...changes,
  };
}

function valueOf(changes: Partial<EmptyField>, language = 'fr'): string | true | undefined {
  return planValues([field(changes)], pickPersona(language, first), today, language)[0]?.value;
}

function options(...values: string[]): EmptyField['options'] {
  return values.map((value) => ({ value, text: `Option ${value}` }));
}

describe('planValues', () => {
  it('follows autocomplete before the name of the field', () => {
    expect(valueOf({ autocomplete: 'shipping postal-code', hint: 'name' })).toBe('69003');
    expect(valueOf({ autocomplete: 'given-name' })).toBe('Camille');
  });

  it('recognizes a field from its name, id, label or placeholder', () => {
    expect(valueOf({ hint: 'userEmail Adresse e-mail' })).toBe('camille.martin100@example.com');
    expect(valueOf({ hint: 'txtCodePostal' })).toBe('69003');
    expect(valueOf({ hint: "Nom de l'entreprise" })).toBe('Atelier Exemple');
    expect(valueOf({ hint: 'Straße und Hausnummer' }, 'de')).toBe('Lindenstraße 12');
    expect(valueOf({ hint: 'Nombre de personnes' })).toBe('2');
  });

  it('follows the name of a field whose type only chooses the keyboard', () => {
    expect(valueOf({ type: 'tel', autocomplete: 'cc-number' })).toBe('4242 4242 4242 4242');
    expect(valueOf({ type: 'tel', autocomplete: 'one-time-code' })).toBe('123456');
    expect(valueOf({ type: 'tel', hint: 'zip' })).toBe('69003');
    expect(valueOf({ type: 'tel', hint: 'contact name' })).toBe('06 39 98 12 34');
    expect(valueOf({ type: 'password', autocomplete: 'cc-csc' })).toBe('123');
    expect(valueOf({ type: 'password', hint: 'login password' })).toBe(testPassword);
    expect(valueOf({ type: 'email', autocomplete: 'username' })).toContain('@example.com');
  });

  it('tells the parts of an address apart', () => {
    expect(valueOf({ hint: 'address[city] City' }, 'en')).toBe('Washington');
    expect(valueOf({ hint: 'billing_address_country Country' }, 'en')).toBe('United States');
    expect(valueOf({ hint: 'address_state State' }, 'en')).toBe('DC');
    expect(valueOf({ hint: 'address1 Address' }, 'en')).toBe('12 Maple Street');
  });

  it('does not take a Spanish name for a French quantity', () => {
    expect(valueOf({ hint: 'empresa Nombre de la empresa' }, 'es')).toBe('Taller Ejemplo');
    expect(valueOf({ hint: 'nombre Nombre de pila' }, 'es')).toBe('Lucía');
    expect(valueOf({ hint: 'Nombre de contacto' }, 'es')).toBe('Lucía García');
    expect(valueOf({ hint: 'quantite Quantité' })).toBe('2');
  });

  it('writes addresses that no mailbox can receive, without accents', () => {
    for (const language of Object.keys(personas)) {
      expect(valueOf({ type: 'email' }, language)).toMatch(/^[a-z]+\.[a-z]+\d{3}@example\.com$/);
    }
  });

  it('takes "Nom" for the last name next to a first name', () => {
    const fields = [field({ hint: 'Prénom' }), field({ id: 1, hint: 'Nom' })];
    const values = planValues(fields, pickPersona('fr', first), today, 'fr');
    expect(values.map(({ value }) => value)).toEqual(['Camille', 'Martin']);
    expect(valueOf({ hint: 'Nom' })).toBe('Camille Martin');
  });

  it('gives the same password to both fields of a sign-up', () => {
    expect(valueOf({ type: 'password', hint: 'password' })).toBe(testPassword);
    expect(valueOf({ type: 'password', hint: 'confirm' })).toBe(testPassword);
  });

  it('respects the lengths', () => {
    expect(valueOf({ hint: 'Prénom', maxLength: 4 })).toBe('Cami');
    expect(valueOf({ type: 'tel', maxLength: 10 })).toBe('0639981234');
    expect(valueOf({ hint: 'card number', maxLength: 16 })).toBe('4242424242424242');
    expect(valueOf({ hint: 'card number', maxLength: 19 })).toBe('4242 4242 4242 4242');
    expect(valueOf({ type: 'textarea', minLength: 200 })).toMatch(/^.{200,}$/);
  });

  it('respects the limits and the step of a number', () => {
    expect(valueOf({ type: 'number' })).toBe('2');
    expect(valueOf({ type: 'number', min: '10', step: '5' })).toBe('10');
    expect(valueOf({ type: 'number', max: '1' })).toBe('1');
    expect(valueOf({ type: 'number', min: '0.5', step: '0.25' })).toBe('2.00');
  });

  it('gives a day to come, or a birth date, within the limits', () => {
    expect(valueOf({ type: 'date' })).toBe('2026-12-29');
    expect(valueOf({ type: 'date', max: '2026-12-24' })).toBe('2026-12-24');
    expect(valueOf({ type: 'date', hint: 'Date de naissance' })).toBe('1990-05-17');
    expect(valueOf({ type: 'week' })).toBe('2026-W53');
    expect(valueOf({ type: 'datetime-local' })).toBe('2026-12-29T10:30');
  });

  it('chooses the country of the person in a list, or the first option', () => {
    expect(valueOf({ type: 'select', options: options('AF', 'FR', 'US') })).toBe('FR');
    expect(valueOf({ type: 'select', options: options('m', 'l') })).toBe('m');
    expect(planValues([field({ type: 'select' })], pickPersona('fr', first), today, 'fr')).toEqual(
      [],
    );
  });

  it('checks boxes, and writes a word when nothing tells what is expected', () => {
    expect(valueOf({ type: 'checkbox' })).toBe(true);
    expect(valueOf({ hint: 'x42' })).toBe('Test');
  });

  it('shows the values as people read them in the page', () => {
    const fields = [
      field({ type: 'select', options: options('FR') }),
      field({ type: 'date', hint: 'Date de naissance' }),
      field({ type: 'radio', label: 'Civilité', choice: 'Madame' }),
      field({ hint: 'Ville' }),
    ];
    const values = planValues(fields, pickPersona('fr', first), today, 'fr');
    expect(values.map(({ shown }) => shown)).toEqual(['Option FR', '17/05/1990', 'Madame', 'Lyon']);
  });
});
