import type { PixelCanvas } from './canvas';

/** Font digit 3x5 untuk label nomor pada lembar swatch. */
const DIGITS: Record<string, readonly string[]> = {
  '0': ['###', '# #', '# #', '# #', '###'],
  '1': [' # ', '## ', ' # ', ' # ', '###'],
  '2': ['###', '  #', '###', '#  ', '###'],
  '3': ['###', '  #', '###', '  #', '###'],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '5': ['###', '#  ', '###', '  #', '###'],
  '6': ['###', '#  ', '###', '# #', '###'],
  '7': ['###', '  #', '  #', ' # ', ' # '],
  '8': ['###', '# #', '###', '# #', '###'],
  '9': ['###', '# #', '###', '  #', '###'],
};

export function numberWidth(text: string): number {
  return text.length * 4 - 1;
}

export function drawNumber(
  canvas: PixelCanvas,
  text: string,
  x: number,
  y: number,
  key: string,
): void {
  let cursor = x;
  for (const char of text) {
    const rows = DIGITS[char];
    if (!rows) throw new Error(`Karakter tidak didukung font: ${char}`);
    rows.forEach((row, ry) => {
      [...row].forEach((cell, rx) => {
        if (cell === '#') canvas.set(cursor + rx, y + ry, key);
      });
    });
    cursor += 4;
  }
}
