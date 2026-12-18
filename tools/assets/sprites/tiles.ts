import { SeededRng } from '../../../src/core/sim/rng';
import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const TILE_SIZE = 32;

/** Bevel konsisten: tepi atas/kiri terang, bawah/kanan gelap. */
function bevel(c: PixelCanvas, light: string, dark: string, fromY = 0): void {
  const last = TILE_SIZE - 1;
  for (let y = fromY; y < TILE_SIZE; y++) {
    c.set(0, y, light);
    c.set(last, y, dark);
  }
  for (let x = 0; x < TILE_SIZE; x++) {
    if (fromY === 0) c.set(x, 0, light);
    c.set(x, last, dark);
  }
  if (fromY === 0) c.set(last, 0, dark);
  c.set(0, last, dark);
}

function drawDirtBody(c: PixelCanvas, rng: SeededRng): void {
  c.fill('dirt_2');
  for (let i = 0; i < 80; i++) {
    c.set(rng.nextInt(TILE_SIZE), rng.nextInt(TILE_SIZE), rng.pick(['dirt_1', 'dirt_3', 'dirt_1']));
  }
  for (let i = 0; i < 6; i++) {
    const x = rng.nextRange(3, 27);
    const y = rng.nextRange(3, 27);
    c.rect(x, y, 3, 2, 'dirt_1');
    c.set(x, y, 'dirt_3');
    c.rect(x + 1, y + 1, 2, 1, 'dirt_0');
  }
}

export function buildDirt(palette: Palette): PixelCanvas {
  const c = new PixelCanvas(TILE_SIZE, TILE_SIZE, palette);
  drawDirtBody(c, SeededRng.fromSeed('tile:dirt'));
  bevel(c, 'dirt_3', 'dirt_0');
  return c;
}

export function buildGrass(palette: Palette): PixelCanvas {
  const c = new PixelCanvas(TILE_SIZE, TILE_SIZE, palette);
  const rng = SeededRng.fromSeed('tile:grass');
  drawDirtBody(c, rng);
  for (let x = 0; x < TILE_SIZE; x++) {
    const depth = 8 + rng.nextInt(4);
    for (let y = 0; y < depth - 1; y++) {
      c.set(x, y, rng.chance(0.18) ? 'grass_1' : 'grass_2');
    }
    c.set(x, depth - 1, 'grass_1');
    c.set(x, depth, 'dirt_1');
  }
  for (let i = 0; i < 14; i++) c.set(rng.nextInt(TILE_SIZE), rng.nextRange(1, 5), 'grass_3');
  c.line(0, 0, TILE_SIZE, true, 'grass_3');
  bevel(c, 'dirt_3', 'dirt_0', 12);
  for (let y = 1; y < 12; y++) {
    c.set(0, y, 'grass_3');
    c.set(TILE_SIZE - 1, y, 'grass_1');
  }
  return c;
}

export function buildStone(palette: Palette): PixelCanvas {
  const c = new PixelCanvas(TILE_SIZE, TILE_SIZE, palette);
  const rng = SeededRng.fromSeed('tile:stone');
  c.fill('stone_2');
  for (let i = 0; i < 70; i++) {
    c.set(rng.nextInt(TILE_SIZE), rng.nextInt(TILE_SIZE), rng.pick(['stone_1', 'stone_3']));
  }
  for (let i = 0; i < 4; i++) {
    let x = rng.nextRange(4, 27);
    let y = rng.nextRange(4, 27);
    const length = rng.nextRange(6, 9);
    for (let step = 0; step < length; step++) {
      c.set(x, y, 'stone_0');
      x = Math.min(TILE_SIZE - 2, Math.max(1, x + rng.nextRange(-1, 1)));
      y = Math.min(TILE_SIZE - 2, y + 1);
    }
  }
  for (let i = 0; i < 5; i++) c.rect(rng.nextRange(2, 26), rng.nextRange(2, 28), 3, 1, 'stone_3');
  bevel(c, 'stone_3', 'stone_0');
  return c;
}

export function buildTiles(palette: Palette): Record<string, PixelCanvas> {
  return {
    'tiles/dirt': buildDirt(palette),
    'tiles/grass': buildGrass(palette),
    'tiles/stone': buildStone(palette),
  };
}
