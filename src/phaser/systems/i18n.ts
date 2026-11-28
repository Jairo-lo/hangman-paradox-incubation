import es from '../../../public/assets/locales/es.json';
import en from '../../../public/assets/locales/en.json';

export type Language = 'es' | 'en';
export const locales = { es, en };
export type Locale = typeof es;
