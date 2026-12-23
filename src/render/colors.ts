import palette from '../../tools/assets/palette.json';

const colors = new Map<string, number>(
  [...palette.base, ...palette.custom].map((entry) => [
    entry.key,
    parseInt(entry.hex.slice(1), 16),
  ]),
);

/** Warna palet sebagai angka 0xRRGGBB untuk PixiJS. */
export function paletteColor(key: string): number {
  const value = colors.get(key);
  if (value === undefined) throw new Error(`Warna di luar palet: ${key}`);
  return value;
}
