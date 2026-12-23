import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

const OUT = 'outline';

/** Ikon item 32x32 dari tile interior: sudut membulat, outline, kilau. */
export function blockIcon(p: Palette, tile: PixelCanvas): PixelCanvas {
  const c = new PixelCanvas(32, 32, p);
  c.blit(tile, 0, 0);
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [31, 0],
    [30, 0],
    [31, 1],
    [0, 31],
    [1, 31],
    [0, 30],
    [31, 31],
    [30, 31],
    [31, 30],
  ] as const) {
    c.set(x, y, null);
  }
  const ring = new PixelCanvas(32, 32, p);
  ring.blit(c, 0, 0);
  ring.outline(OUT);
  const edge = c.clone();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (c.get(x, y) === null) continue;
      const border =
        x === 0 ||
        y === 0 ||
        x === 31 ||
        y === 31 ||
        c.get(x - 1, y) === null ||
        c.get(x + 1, y) === null ||
        c.get(x, y - 1) === null ||
        c.get(x, y + 1) === null;
      if (border) edge.set(x, y, OUT);
    }
  }
  edge.rect(3, 2, 6, 1, 'white');
  edge.set(2, 3, 'white');
  return edge;
}

/** Drop di dunia 16x16, digambar dari tile tengah yang dikecilkan 2x. */
export function dropSprite(p: Palette, tile: PixelCanvas): PixelCanvas {
  const crop = new PixelCanvas(28, 28, p);
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) crop.set(x, y, tile.get(x + 2, y + 2));
  const small = crop.downsample2();
  const c = new PixelCanvas(16, 16, p);
  c.blit(small, 1, 1);
  for (const [x, y] of [
    [1, 1],
    [14, 1],
    [1, 14],
    [14, 14],
  ] as const) {
    c.set(x, y, null);
  }
  const out = c.clone();
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (c.get(x, y) === null) continue;
      if (
        c.get(x - 1, y) === null ||
        c.get(x + 1, y) === null ||
        c.get(x, y - 1) === null ||
        c.get(x, y + 1) === null
      ) {
        out.set(x, y, OUT);
      }
    }
  }
  return out;
}

function arrowRight(p: Palette): PixelCanvas {
  const c = new PixelCanvas(24, 24, p);
  c.rect(3, 9, 10, 6, 'white');
  for (let i = 0; i < 9; i++) c.rect(13 + i, 12 - (9 - i) + 0, 1, (9 - i) * 2 - 0, 'white');
  c.outline('ctrl_0');
  return c;
}

function arrowUp(p: Palette): PixelCanvas {
  const c = new PixelCanvas(24, 24, p);
  c.rect(9, 11, 6, 10, 'white');
  for (let i = 0; i < 9; i++) c.rect(12 - (9 - i), 11 - i, (9 - i) * 2, 1, 'white');
  c.outline('ctrl_0');
  return c;
}

function gloveIcon(p: Palette): PixelCanvas {
  const c = new PixelCanvas(24, 24, p);
  c.rect(5, 8, 14, 11, 'ember_2');
  c.rect(7, 4, 3, 6, 'ember_2');
  c.rect(11, 3, 3, 7, 'ember_2');
  c.rect(15, 4, 3, 6, 'ember_2');
  c.rect(1, 11, 5, 4, 'ember_2');
  c.rect(5, 17, 14, 2, 'ember_1');
  c.rect(5, 8, 14, 1, 'ember_3');
  c.rect(7, 4, 3, 1, 'ember_3');
  c.rect(11, 3, 3, 1, 'ember_3');
  c.rect(15, 4, 3, 1, 'ember_3');
  c.rect(5, 15, 14, 2, 'white');
  c.outline('ctrl_0');
  return c;
}

export function buildUiIcons(p: Palette): Record<string, PixelCanvas> {
  const right = arrowRight(p);
  return {
    'ui/arrow_right': right,
    'ui/arrow_left': right.flipH(),
    'ui/arrow_up': arrowUp(p),
    'ui/glove': gloveIcon(p),
  };
}

/** Percikan benturan 16x16, 3 frame. */
export function buildSparks(p: Palette): Record<string, PixelCanvas> {
  const frames: Record<string, PixelCanvas> = {};
  const radii = [3, 5, 7];
  radii.forEach((r, i) => {
    const c = new PixelCanvas(16, 16, p);
    const color = i === 0 ? 'white' : i === 1 ? 'sun_2' : 'sun_1';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const inner = i === 2 ? r - 2 : 1;
      c.stroke(
        Math.round(7.5 + Math.cos(a) * inner),
        Math.round(7.5 + Math.sin(a) * inner),
        Math.round(7.5 + Math.cos(a) * r),
        Math.round(7.5 + Math.sin(a) * r),
        k % 2 === 0 ? color : 'sun_0',
      );
    }
    if (i < 2) c.rect(6, 6, 4, 4, 'white');
    frames[`fx/spark_${i}`] = c;
  });
  return frames;
}
