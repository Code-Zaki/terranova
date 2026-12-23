import { id } from './id';

export class MissingTranslationError extends Error {
  constructor(readonly key: string) {
    super(`Terjemahan tidak ditemukan: ${key}`);
    this.name = 'MissingTranslationError';
  }
}

export type TranslateParams = Readonly<Record<string, string | number>>;
export type Translator = (key: string, params?: TranslateParams) => string;

export interface I18n {
  readonly t: Translator;
  readonly hasKey: (key: string) => boolean;
}

/** Translator fail-fast: kunci yang hilang melempar galat, bukan menampilkan teks kosong. */
export function createI18n(dictionary: Readonly<Record<string, string>>): I18n {
  const hasKey = (key: string): boolean => Object.hasOwn(dictionary, key);
  const t: Translator = (key, params) => {
    const template = dictionary[key];
    if (template === undefined) throw new MissingTranslationError(key);
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = params[name];
      return value === undefined ? match : String(value);
    });
  };
  return { t, hasKey };
}

export const i18n = createI18n(id);
export { id as dictionaryId };
