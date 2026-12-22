export interface Persona {
  givenName: string;
  familyName: string;
  phone: string;
  street: string;
  streetDetail: string;
  postalCode: string;
  city: string;
  region: string;
  countryCode: string;
  country: string;
  company: string;
  jobTitle: string;
  subject: string;
  sentence: string;
  birthday: string;
  // Ends the email and the username, so that a second test does not reuse the same account.
  number: number;
}

// Phone numbers kept for fiction where the country has some, or never assigned.
export const personas: Record<
  string,
  { givenNames: string[]; familyNames: string[] } & Omit<
    Persona,
    'givenName' | 'familyName' | 'number'
  >
> = {
  fr: {
    givenNames: ['Camille', 'Louise', 'Karim', 'Hélène'],
    familyNames: ['Martin', 'Bernard', 'Lefèvre', 'Diallo'],
    phone: '06 39 98 12 34',
    street: '12 rue des Lilas',
    streetDetail: 'Bâtiment B',
    postalCode: '69003',
    city: 'Lyon',
    region: 'Auvergne-Rhône-Alpes',
    countryCode: 'FR',
    country: 'France',
    company: 'Atelier Exemple',
    jobTitle: 'Chargée de projet',
    subject: 'Demande de renseignements',
    sentence: 'Ceci est un message de test, envoyé pour vérifier le formulaire.',
    birthday: '17/05/1990',
  },
  en: {
    givenNames: ['Emma', 'Noah', 'Zoë', 'Marcus'],
    familyNames: ['Johnson', "O'Brien", 'Walker', 'Nguyen'],
    phone: '(202) 555-0143',
    street: '12 Maple Street',
    streetDetail: 'Apt 4',
    postalCode: '20001',
    city: 'Washington',
    region: 'DC',
    countryCode: 'US',
    country: 'United States',
    company: 'Example Studio',
    jobTitle: 'Project manager',
    subject: 'Request for information',
    sentence: 'This is a test message, sent to check the form.',
    birthday: '05/17/1990',
  },
  es: {
    givenNames: ['Lucía', 'Mateo', 'Begoña', 'Iker'],
    familyNames: ['García', 'Muñoz', 'Fernández', 'Ibáñez'],
    phone: '600 000 000',
    street: 'Calle de las Lilas, 12',
    streetDetail: '3.º B',
    postalCode: '28004',
    city: 'Madrid',
    region: 'Madrid',
    countryCode: 'ES',
    country: 'España',
    company: 'Taller Ejemplo',
    jobTitle: 'Jefa de proyecto',
    subject: 'Solicitud de información',
    sentence: 'Este es un mensaje de prueba, enviado para comprobar el formulario.',
    birthday: '17/05/1990',
  },
  de: {
    givenNames: ['Jürgen', 'Anna', 'Leyla', 'Björn'],
    familyNames: ['Müller', 'Schmidt', 'Weiß', 'Yılmaz'],
    phone: '0171 3920012',
    street: 'Lindenstraße 12',
    streetDetail: '2. Stock',
    postalCode: '10115',
    city: 'Berlin',
    region: 'Berlin',
    countryCode: 'DE',
    country: 'Deutschland',
    company: 'Beispiel GmbH',
    jobTitle: 'Projektleitung',
    subject: 'Anfrage',
    sentence: 'Dies ist eine Testnachricht, um das Formular zu prüfen.',
    birthday: '17.05.1990',
  },
};

export function pickPersona(language: string, random: () => number): Persona {
  const source = personas[language];
  if (source === undefined) {
    throw new Error(`No fictional person for the language "${language}".`);
  }
  const { givenNames, familyNames, ...rest } = source;
  const pick = (names: string[]): string => {
    const name = names[Math.floor(random() * names.length)];
    if (name === undefined) {
      throw new Error('A list of names is empty.');
    }
    return name;
  };
  return {
    givenName: pick(givenNames),
    familyName: pick(familyNames),
    number: 100 + Math.floor(random() * 900),
    ...rest,
  };
}
