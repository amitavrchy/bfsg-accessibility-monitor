import { de } from './de';
import { en, type MessageKey } from './en';

export type Locale = 'de' | 'en';
export const SUPPORTED_LOCALES: Locale[] = ['de', 'en'];
export type { MessageKey };

const dictionaries: Record<Locale, Record<MessageKey, string>> = { de, en };

export function isLocale(x: unknown): x is Locale {
  return typeof x === 'string' && (SUPPORTED_LOCALES as string[]).includes(x);
}

/** Translate a key, interpolating `{name}` placeholders. Falls back to English, then the key. */
export function t(locale: Locale, key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = dictionaries[locale]?.[key] ?? en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in params ? String(params[name]) : `{${name}}`,
  );
}

export function formatDate(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Berlin',
  }).format(new Date(iso));
}
