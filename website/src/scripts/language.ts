const languageKey = 'panoplie.language';

export function saveLanguage(language: string): void {
  try {
    localStorage.setItem(languageKey, language);
  } catch (error: unknown) {
    // A browser that blocks the storage throws here: the link still opens the chosen language.
    console.error(error);
  }
}

export function savedLanguage(): string | null {
  try {
    return localStorage.getItem(languageKey);
  } catch (error: unknown) {
    console.error(error);
    return null;
  }
}

export function preferredLanguage(
  wanted: readonly string[],
  available: readonly string[],
): string | undefined {
  const base = (language: string) => language.toLowerCase().split('-')[0];
  for (const language of wanted) {
    const match = available.find((other) => base(other) === base(language));
    if (match) {
      return match;
    }
  }
  return undefined;
}
