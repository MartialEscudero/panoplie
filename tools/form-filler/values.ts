import type { EmptyField, PlannedValue } from './collect';
import type { Persona } from './personas';

// Always the same one: needed to sign in after a test sign-up.
export const testPassword = 'Panoplie-2026!';

const birthDate = '1990-05-17';

function normalize(text: string): string {
  return text
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type Content =
  | 'username'
  | 'email'
  | 'phone'
  | 'givenName'
  | 'familyName'
  | 'fullName'
  | 'company'
  | 'jobTitle'
  | 'street'
  | 'streetDetail'
  | 'postalCode'
  | 'city'
  | 'region'
  | 'countryCode'
  | 'country'
  | 'website'
  | 'password'
  | 'birthday'
  | 'cardNumber'
  | 'cardExpiry'
  | 'cardCode'
  | 'code'
  | 'number'
  | 'subject'
  | 'message';

const byAutocomplete: Record<string, Content> = {
  username: 'username',
  email: 'email',
  tel: 'phone',
  'tel-national': 'phone',
  name: 'fullName',
  'given-name': 'givenName',
  'family-name': 'familyName',
  organization: 'company',
  'organization-title': 'jobTitle',
  'street-address': 'street',
  'address-line1': 'street',
  'address-line2': 'streetDetail',
  'postal-code': 'postalCode',
  'address-level2': 'city',
  'address-level1': 'region',
  country: 'countryCode',
  'country-name': 'country',
  url: 'website',
  bday: 'birthday',
  'new-password': 'password',
  'current-password': 'password',
  'one-time-code': 'code',
  'cc-name': 'fullName',
  'cc-number': 'cardNumber',
  'cc-exp': 'cardExpiry',
  'cc-csc': 'cardCode',
};

// Tried in this order: "company name" must not be taken for a name, nor "email address" for a street.
const byHint: [RegExp, Content][] = [
  [/\b(e ?mail|courriel|correo)\b/, 'email'],
  [/\b(user ?name|login|identifiant|pseudo|usuario|benutzername|nickname)\b/, 'username'],
  [
    /\b(phone ?(number)?|tel|telephone|mobile|portable|telefono|movil|telefon|handy|telefone|celular)\b/,
    'phone',
  ],
  [
    /\b(card ?number|numero de carte|numero de tarjeta|kartennummer|numero do cartao)\b/,
    'cardNumber',
  ],
  [/\b(cvc|cvv|csc|cryptogramme)\b/, 'cardCode'],
  [/\b(birth ?(day|date)?|naissance|nacimiento|geburtsdatum|geburtstag|nascimento)\b/, 'birthday'],
  // "Nombre de" asks for a quantity in French, but for a name in Spanish: "nombre de la empresa".
  [
    /\b(nombre de (?!(la|el|los|las|tu|su|pila|empresa|contacto|cliente|titular|persona)\b)|(quantity|quantite|qty|cantidad|anzahl|quantidade|age|edad|alter|idade)\b)/,
    'number',
  ],
  [/\b(company|organi[sz]ation|societe|entreprise|empresa|firma|unternehmen)\b/, 'company'],
  [/\b(job|position|fonction|profession|puesto|cargo|beruf)\b/, 'jobTitle'],
  [
    /\b(zip|zip ?code|post ?code|postal ?code|code postal|codigo postal|cp|plz|postleitzahl|cep)\b/,
    'postalCode',
  ],
  [
    /\b(address (line )?2|adresse 2|complement|complemento|adresszusatz|apartment)\b/,
    'streetDetail',
  ],
  [/\b(city|town|ville|commune|ciudad|localidad|stadt|ort|cidade)\b/, 'city'],
  [/\b(country|pays|pais|land)\b/, 'country'],
  [/\b(region|state|province|departement|provincia|bundesland|estado)\b/, 'region'],
  // After the other parts of an address, often named "address[city]".
  [/\b(address|street|adresse|rue|direccion|calle|strasse|endereco|rua)\b/, 'street'],
  [/\b(website|web ?site|url|site web|site internet|sitio web|webseite)\b/, 'website'],
  [/\b(first ?name|given ?name|prenom|fname|vorname|primeiro nome|nombre de pila)\b/, 'givenName'],
  [
    /\b(last ?name|family ?name|surname|lname|nom de famille|apellidos?|nachname|sobrenome)\b/,
    'familyName',
  ],
  [/\b(subject|sujet|objet|asunto|betreff|assunto)\b/, 'subject'],
  [
    /\b(message|comments?|commentaire|mensaje|comentario|nachricht|kommentar|mensagem)\b/,
    'message',
  ],
  [/\b(name|nom|nombre|nome)\b/, 'fullName'],
  [/\b(code|otp|pin)\b/, 'code'],
];

// Sites use "tel" for its numeric keyboard and "password" to hide a code: the name can then tell more.
const byType: Record<string, { usual: Content; others: Content[] }> = {
  email: { usual: 'email', others: [] },
  tel: {
    usual: 'phone',
    others: ['cardNumber', 'cardExpiry', 'cardCode', 'postalCode', 'code', 'birthday', 'number'],
  },
  url: { usual: 'website', others: [] },
  password: { usual: 'password', others: ['cardCode', 'code'] },
};

function contentOf(field: EmptyField): Content | null {
  // The last word of autocomplete is the one that names the content: "shipping postal-code".
  const token = field.autocomplete.toLowerCase().trim().split(/\s+/).at(-1) ?? '';
  const hint = normalize(field.hint);
  const named =
    byAutocomplete[token] ?? byHint.find(([pattern]) => pattern.test(hint))?.[1] ?? null;
  const typed = byType[field.type];
  if (typed === undefined) {
    return named;
  }
  return named !== null && typed.others.includes(named) ? named : typed.usual;
}

function plain(name: string): string {
  return normalize(name).replace(/ /g, '');
}

function textFor(content: Content, person: Persona): string {
  switch (content) {
    case 'username':
      return `${plain(person.givenName)}${person.number}`;
    case 'email':
      return `${plain(person.givenName)}.${plain(person.familyName)}${person.number}@example.com`;
    case 'fullName':
      return `${person.givenName} ${person.familyName}`;
    case 'website':
      return 'https://www.example.com';
    case 'password':
      return testPassword;
    case 'cardNumber':
      // The test number published by the payment services: no bank accepts it.
      return '4242 4242 4242 4242';
    case 'cardExpiry':
      return '12/34';
    case 'cardCode':
      return '123';
    case 'code':
      return '123456';
    case 'number':
      return '2';
    case 'message':
      return person.sentence;
    default:
      return person[content];
  }
}

function fitLength(text: string, { minLength, maxLength }: EmptyField): string {
  let fitted = text;
  while (fitted.length < minLength) {
    fitted = `${fitted} ${text}`;
  }
  if (maxLength < 0 || fitted.length <= maxLength) {
    return fitted;
  }
  // A number loses its separators before its digits.
  const compact = /[a-z]/i.test(fitted) ? fitted : fitted.replace(/\D/g, '');
  return compact.slice(0, maxLength).trimEnd();
}

function numberFor({ min, max, step }: EmptyField): string {
  const lowest = min === '' ? null : Number(min);
  const highest = max === '' ? null : Number(max);
  const size = Number(step) > 0 ? Number(step) : 1;
  const base = lowest ?? 0;
  const wanted = Math.max(base, Math.min(2, highest ?? 2));
  const decimals = Math.max(...[min, step].map((text) => text.split('.')[1]?.length ?? 0));
  const value = base + Math.floor((wanted - base) / size) * size;
  return value.toFixed(decimals);
}

function isoWeek(date: Date): string {
  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((thursday.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// In a week, as for a booking, or the birth date when the field asks for it.
function dateFor(field: EmptyField, today: Date): string {
  const next = new Date(today.getTime() + 7 * 86_400_000);
  const day = contentOf(field) === 'birthday' ? birthDate : next.toISOString().slice(0, 10);
  const wanted: Record<string, string> = {
    date: day,
    month: day.slice(0, 7),
    week: isoWeek(next),
    time: '10:30',
    'datetime-local': `${day}T10:30`,
  };
  const value = wanted[field.type] ?? day;
  // These formats sort like texts.
  if (field.min !== '' && value < field.min) {
    return field.min;
  }
  return field.max !== '' && value > field.max ? field.max : value;
}

const dateTypes = ['date', 'month', 'week', 'time', 'datetime-local'];

function optionFor(field: EmptyField, person: Persona): string | null {
  const known = [person.countryCode, person.country, person.region].map(normalize);
  return (
    (
      field.options.find(({ value, text }) =>
        [value, text].some((name) => known.includes(normalize(name))),
      ) ?? field.options[0]
    )?.value ?? null
  );
}

function valueFor(
  field: EmptyField,
  hasGivenName: boolean,
  person: Persona,
  today: Date,
): string | null {
  if (field.type === 'select') {
    return optionFor(field, person);
  }
  if (field.type === 'number') {
    return numberFor(field);
  }
  if (dateTypes.includes(field.type)) {
    return dateFor(field, today);
  }
  const content = contentOf(field);
  if (content === null) {
    const isNumeric = ['numeric', 'decimal'].includes(field.inputMode);
    return isNumeric
      ? '42'
      : fitLength(field.type === 'textarea' ? person.sentence : 'Test', field);
  }
  // Next to a field for the first name, "Name" asks for the last one.
  const exact = content === 'fullName' && hasGivenName ? 'familyName' : content;
  return fitLength(textFor(exact, person), field);
}

function shownFor(field: EmptyField, value: string, language: string): string {
  if (field.type === 'select') {
    return field.options.find((option) => option.value === value)?.text || value;
  }
  if (field.type === 'date') {
    return new Intl.DateTimeFormat(language, { timeZone: 'UTC' }).format(new Date(value));
  }
  return value;
}

export function planValues(
  fields: EmptyField[],
  person: Persona,
  today: Date,
  language: string,
): PlannedValue[] {
  const formsWithGivenName = new Set(
    fields.filter((field) => contentOf(field) === 'givenName').map((field) => field.form),
  );
  return fields.flatMap((field): PlannedValue[] => {
    const { id, form, label, type, choice } = field;
    if (type === 'checkbox' || type === 'radio') {
      return [{ id, form, type, label, value: true, shown: choice }];
    }
    const value = valueFor(field, formsWithGivenName.has(form), person, today);
    return value === null
      ? []
      : [{ id, form, type, label, value, shown: shownFor(field, value, language) }];
  });
}
