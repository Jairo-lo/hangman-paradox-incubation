import es from '../../../public/assets/locales/es.json';
import en from '../../../public/assets/locales/en.json';

export const supportedLanguages = ['es', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];
export const locales = { es, en };
export type Locale = typeof es;

export function isLanguage(value: unknown): value is Language {
  return value === 'es' || value === 'en';
}

export function getLocale(language: Language): Locale {
  return locales[language];
}

export function flattenLocaleKeys(node: unknown, prefix = ''): string[] {
  if (Array.isArray(node)) {
    return node.map((_item, index) => prefix + '[' + String(index) + ']');
  }
  if (node && typeof node === 'object') {
    return Object.entries(node as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .flatMap(([key, value]) => flattenLocaleKeys(value, prefix ? prefix + '.' + key : key));
  }
  return prefix ? [prefix] : [];
}
