import { PixelCanvas } from '../lib/canvas';
import { drawNumber, numberWidth } from '../lib/font';
import { type Palette, type PaletteEntry, luminance } from '../lib/palette';

const CELL = 32;
const GAP = 4;
const COLUMNS = 12;
const SECTION_GAP = 12;
export const SWATCH_SCALE = 3;

function drawGrid(canvas: PixelCanvas, entries: readonly PaletteEntry[], originY: number): number {
  entries.forEach((entry, index) => {
    const col = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const x = GAP + col * (CELL + GAP);
    const y = originY + row * (CELL + GAP);
    canvas.rect(x - 1, y - 1, CELL + 2, CELL + 2, 'ctrl_1');
    canvas.rect(x, y, CELL, CELL, entry.key);
    const label = String(entry.number);
    const labelKey = luminance(entry) > 140 ? 'outline' : 'white';
    drawNumber(canvas, label, x + CELL - numberWidth(label) - 2, y + CELL - 7, labelKey);
  });
  return originY + Math.ceil(entries.length / COLUMNS) * (CELL + GAP);
}

/** Lembar swatch: palet dasar di atas, ramp kustomisasi di bawah. Nomor cocok dengan docs/PALETTE.md. */
export function buildSwatchSheet(palette: Palette): PixelCanvas {
  const rowsBase = Math.ceil(palette.base.length / COLUMNS);
  const rowsCustom = Math.ceil(palette.custom.length / COLUMNS);
  const width = GAP + COLUMNS * (CELL + GAP);
  const height = GAP + rowsBase * (CELL + GAP) + SECTION_GAP + rowsCustom * (CELL + GAP);
  const sheet = new PixelCanvas(width, height, palette);
  sheet.fill('outline');
  const afterBase = drawGrid(sheet, palette.base, GAP);
  sheet.rect(GAP, afterBase + 3, width - GAP * 2, 2, 'ctrl_1');
  drawGrid(sheet, palette.custom, afterBase + SECTION_GAP);
  return sheet.scaled(SWATCH_SCALE);
}
