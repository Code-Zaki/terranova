import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const CHARACTER_WIDTH = 32;
export const CHARACTER_HEIGHT = 48;

/** Urutan gambar dari bawah ke atas. */
export const CHARACTER_LAYERS = ['body', 'shoes', 'pants', 'shirt', 'face', 'hair'] as const;
export type CharacterLayer = (typeof CHARACTER_LAYERS)[number];

const blank = (palette: Palette): PixelCanvas =>
  new PixelCanvas(CHARACTER_WIDTH, CHARACTER_HEIGHT, palette);

function buildBody(p: Palette): PixelCanvas {
  const c = blank(p);
  c.rect(8, 4, 16, 16, 'skin_2');
  for (const [x, y] of [
    [8, 4],
    [23, 4],
    [8, 19],
    [23, 19],
  ] as const) {
    c.set(x, y, null);
  }
  c.rect(10, 20, 12, 14, 'skin_2');
  c.rect(7, 21, 3, 12, 'skin_2');
  c.rect(22, 21, 3, 12, 'skin_2');
  c.rect(11, 34, 5, 10, 'skin_2');
  c.rect(17, 34, 5, 10, 'skin_2');
  c.rect(10, 44, 6, 4, 'skin_2');
  c.rect(17, 44, 6, 4, 'skin_2');
  c.rect(9, 5, 3, 1, 'skin_3');
  c.rect(9, 6, 1, 2, 'skin_3');
  c.rect(22, 6, 1, 12, 'skin_1');
  c.rect(10, 18, 12, 1, 'skin_1');
  c.rect(23, 22, 1, 10, 'skin_1');
  c.outline('ink');
  return c;
}

function buildShoes(p: Palette): PixelCanvas {
  const c = blank(p);
  for (const x of [10, 17]) {
    c.rect(x, 44, 6, 4, 'shoe_1');
    c.rect(x, 47, 6, 1, 'shoe_0');
    c.rect(x + 1, 44, 2, 1, 'shoe_0');
  }
  return c;
}

function buildPants(p: Palette): PixelCanvas {
  const c = blank(p);
  c.rect(10, 32, 12, 2, 'pants_1');
  c.rect(10, 32, 12, 1, 'pants_0');
  for (const x of [11, 17]) {
    c.rect(x, 34, 5, 10, 'pants_1');
    c.rect(x, 34, 1, 10, 'pants_2');
    c.rect(x + 4, 34, 1, 10, 'pants_0');
  }
  return c;
}

function buildShirt(p: Palette): PixelCanvas {
  const c = blank(p);
  c.rect(10, 20, 12, 12, 'shirt_1');
  c.rect(7, 21, 3, 7, 'shirt_1');
  c.rect(22, 21, 3, 7, 'shirt_1');
  c.rect(21, 20, 1, 12, 'shirt_0');
  c.rect(10, 31, 12, 1, 'shirt_0');
  c.rect(24, 21, 1, 7, 'shirt_0');
  c.rect(7, 27, 3, 1, 'shirt_0');
  c.rect(22, 27, 3, 1, 'shirt_0');
  c.rect(14, 20, 4, 1, 'shirt_0');
  c.rect(11, 21, 3, 1, 'shirt_2');
  c.rect(11, 22, 1, 3, 'shirt_2');
  c.rect(8, 22, 1, 3, 'shirt_2');
  return c;
}

function buildFace(p: Palette): PixelCanvas {
  const c = blank(p);
  for (const x of [11, 18]) {
    c.rect(x, 12, 3, 4, 'white');
    c.rect(x + 1, 13, 2, 3, 'ink');
  }
  c.rect(14, 17, 4, 1, 'skin_0');
  return c;
}

function buildHair(p: Palette): PixelCanvas {
  const c = blank(p);
  c.rect(8, 4, 16, 6, 'hair_1');
  c.set(8, 4, null);
  c.set(23, 4, null);
  c.rect(8, 10, 2, 4, 'hair_1');
  c.rect(22, 10, 2, 4, 'hair_1');
  c.rect(10, 10, 3, 1, 'hair_1');
  c.rect(19, 10, 3, 1, 'hair_1');
  c.rect(10, 9, 12, 1, 'hair_0');
  c.rect(10, 5, 5, 1, 'hair_2');
  c.rect(9, 6, 1, 3, 'hair_2');
  c.rect(22, 5, 1, 4, 'hair_0');
  return c;
}

export function buildCharacterLayers(palette: Palette): Record<CharacterLayer, PixelCanvas> {
  return {
    body: buildBody(palette),
    shoes: buildShoes(palette),
    pants: buildPants(palette),
    shirt: buildShirt(palette),
    face: buildFace(palette),
    hair: buildHair(palette),
  };
}

/** Menyusun semua lapisan menjadi satu sprite (untuk pratinjau). */
export function composeCharacter(palette: Palette): PixelCanvas {
  const layers = buildCharacterLayers(palette);
  const out = blank(palette);
  for (const name of CHARACTER_LAYERS) out.blit(layers[name], 0, 0);
  return out;
}

export const characterFrameName = (layer: CharacterLayer): string => `character/${layer}`;
