import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data';
import { MissingTranslationError, createI18n, dictionaryId, i18n } from '../../src/i18n';

describe('i18n', () => {
  it('semua nameKey item ada di kamus Bahasa Indonesia', () => {
    for (const item of loadGameData().items.values()) expect(i18n.hasKey(item.nameKey)).toBe(true);
  });

  it('kunci yang hilang melempar galat (fail-fast)', () => {
    expect(() => i18n.t('tidak.ada')).toThrow(MissingTranslationError);
  });

  it('mengisi parameter dan membiarkan parameter yang tidak diberikan', () => {
    const { t } = createI18n({ a: 'skala {scale}x dan {lain}' });
    expect(t('a', { scale: 3.5 })).toBe('skala 3.5x dan {lain}');
  });

  it('semua nilai kamus berupa teks tidak kosong', () => {
    for (const [key, value] of Object.entries(dictionaryId)) {
      expect(value.length, key).toBeGreaterThan(0);
    }
  });
});
