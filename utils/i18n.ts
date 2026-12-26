import { setLanguage } from 'shotbrush-core/i18n';
import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';
import { i18n as browserI18n } from '#i18n';

export type Language = 'system' | 'fr' | 'en' | 'es' | 'de';

export const language = storage.defineItem<Language>('sync:language', {
  fallback: 'system',
});

type Translate = (key: string, substitutions?: string[]) => string;

let messages: Record<string, { message: string } | undefined> | null = null;

// browser.i18n always follows the browser language: a chosen language is read from its own messages.json.
async function readMessages(value: Language): Promise<typeof messages> {
  if (value === 'system') {
    return null;
  }
  const url = browser.runtime.getURL(`/_locales/${value}/messages.json` as '/');
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Panoplie: the "${value}" messages could not be loaded (${response.status}).`);
  }
  return (await response.json()) as typeof messages;
}

// The texts of the capture and of the image editor come with their engine.
export async function loadLanguage(value: Language): Promise<void> {
  messages = await readMessages(value);
  setLanguage(i18n.t('lang'));
}

const translate: Translate = (key, substitutions) => {
  if (messages === null) {
    return (browserI18n.t as Translate)(key, substitutions);
  }
  const entry = messages[key.replaceAll('.', '_')];
  if (!entry) {
    throw new Error(`Panoplie: the message "${key}" is missing.`);
  }
  return entry.message.replace(
    /\$(\d)/g,
    (match, index: string) => substitutions?.[Number(index) - 1] ?? match,
  );
};

export const i18n = { t: translate as typeof browserI18n.t };
