import { AUTOTILE_VARIANTS, terrainFrameName } from '../../../src/data/atlasNames';
import { EdgeBit } from '../../../src/core/world/autotile';
import { SeededRng } from '../../../src/core/sim/rng';
import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const TILE = 32;

interface Ramp {
  readonly dark: string;
  readonly shade: string;
  readonly base: string;
  readonly light: string;
}

const ramp = (name: string): Ramp => ({
  dark: `${name}_0`,
  shade: `${name}_1`,
  base: `${name}_2`,
  light: `${name}_3`,
});

const DIRT = ramp('dirt');
const STONE = ramp('stone');
const GRASS = ramp('grass');

/** Pola tanah yang dapat diulang: strata bergelombang horizontal, kerikil, dan bintik 2x1. */
function dirtBody(p: Palette, variant: number, moss: boolean): PixelCanvas {
  const c = new PixelCanvas(TILE, TILE, p);
  const rng = SeededRng.fromSeed(`dirt:${variant}`);
  c.fill(DIRT.base);
  for (let band = 0; band < 3; band++) {
    const baseY = 4 + band * 11 + variant * 2;
    const phase = rng.next() * Math.PI * 2;
    const harmonic = 1 + rng.nextInt(2);
    for (let x = 0; x < TILE; x++) {
      const y = baseY + Math.round(1.6 * Math.sin((2 * Math.PI * harmonic * x) / TILE + phase));
      c.wrapSet(x, y, DIRT.shade);
      c.wrapSet(x, y + 1, DIRT.shade);
      if (x % 3 !== 0) c.wrapSet(x, y + 2, DIRT.light);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = rng.nextInt(TILE);
    const y = rng.nextInt(TILE);
    c.wrapRect(x, y, 3, 3, DIRT.shade);
    c.wrapRect(x, y, 2, 1, DIRT.light);
    c.wrapRect(x + 1, y + 2, 2, 1, DIRT.dark);
  }
  for (let i = 0; i < 7; i++) c.wrapRect(rng.nextInt(TILE), rng.nextInt(TILE), 2, 1, DIRT.dark);
  if (moss)
    for (let i = 0; i < 5; i++) c.wrapRect(rng.nextInt(TILE), rng.nextInt(TILE), 2, 1, GRASS.dark);
  return c;
}

/** Pola batu yang dapat diulang: retakan melengkung, kilau 2x1, dan lubang kecil 2x2. */
function stoneBody(p: Palette, variant: number): PixelCanvas {
  const c = new PixelCanvas(TILE, TILE, p);
  const rng = SeededRng.fromSeed(`stone:${variant}`);
  c.fill(STONE.base);
  for (let i = 0; i < 3; i++) {
    let x = rng.nextInt(TILE);
    let y = rng.nextInt(TILE);
    const length = rng.nextRange(7, 10);
    for (let step = 0; step < length; step++) {
      c.wrapSet(x, y, STONE.dark);
      c.wrapSet(x + 1, y, STONE.shade);
      x += rng.nextRange(-1, 1);
      y += 1;
    }
  }
  for (let i = 0; i < 8; i++) c.wrapRect(rng.nextInt(TILE), rng.nextInt(TILE), 2, 1, STONE.light);
  for (let i = 0; i < 4; i++) c.wrapRect(rng.nextInt(TILE), rng.nextInt(TILE), 2, 2, STONE.shade);
  return c;
}

function clearCorner(c: PixelCanvas, corner: 'ne' | 'nw' | 'se' | 'sw'): void {
  const steps = [3, 2, 1];
  steps.forEach((count, i) => {
    for (let k = 0; k < count; k++) {
      const x = corner.endsWith('e') ? TILE - 1 - k : k;
      const y = corner.startsWith('n') ? i : TILE - 1 - i;
      c.set(x, y, null);
    }
  });
}

/** Tepi menurut tetangga terbuka: terang di atas dan kiri, gelap di bawah dan kanan, sudut membulat. */
function applyEdges(c: PixelCanvas, mask: number, r: Ramp): void {
  const last = TILE - 1;
  const n = (mask & EdgeBit.N) !== 0;
  const e = (mask & EdgeBit.E) !== 0;
  const s = (mask & EdgeBit.S) !== 0;
  const w = (mask & EdgeBit.W) !== 0;
  if (w) for (let y = 0; y < TILE; y++) c.set(0, y, r.light);
  if (n) for (let x = 0; x < TILE; x++) c.set(x, 0, r.light);
  if (e) {
    for (let y = 0; y < TILE; y++) {
      c.set(last, y, r.dark);
      c.set(last - 1, y, r.shade);
    }
  }
  if (s) {
    for (let x = 0; x < TILE; x++) {
      c.set(x, last, r.dark);
      c.set(x, last - 1, r.shade);
    }
  }
  const corners: ['ne' | 'nw' | 'se' | 'sw', boolean][] = [
    ['ne', n && e],
    ['nw', n && w],
    ['se', s && e],
    ['sw', s && w],
  ];
  const rounded = corners.filter(([, on]) => on).map(([name]) => name);
  for (const name of rounded) clearCorner(c, name);
  if (rounded.length > 0) {
    const edge: [number, number, string][] = [];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (c.get(x, y) === null) continue;
        const nearHole =
          (x > 0 && c.get(x - 1, y) === null) ||
          (x < last && c.get(x + 1, y) === null) ||
          (y > 0 && c.get(x, y - 1) === null) ||
          (y < last && c.get(x, y + 1) === null);
        if (nearHole) edge.push([x, y, y < TILE / 2 ? r.light : r.dark]);
      }
    }
    for (const [x, y, key] of edge) c.set(x, y, key);
  }
}

/** Tutup rumput: tebal sekitar 6-7 px, bergelombang periodik sehingga tile bersebelahan menyambung. */
function applyGrassCap(c: PixelCanvas, mask: number, variant: number): void {
  const rng = SeededRng.fromSeed(`grasscap:${variant}`);
  const depthAt = (x: number): number =>
    6 +
    Math.round(
      1.3 * Math.sin((2 * Math.PI * 2 * x) / TILE + 0.6) +
        0.8 * Math.sin((2 * Math.PI * 3 * x) / TILE + 1.9),
    );
  for (let x = 0; x < TILE; x++) {
    const depth = depthAt(x);
    for (let y = 0; y < depth - 1; y++) c.set(x, y, GRASS.base);
    c.set(x, depth - 1, GRASS.shade);
    c.set(x, depth, GRASS.dark);
  }
  for (let x = 0; x < TILE; x++) c.set(x, 0, GRASS.light);
  for (let i = 0; i < 9; i++) {
    const x = rng.nextInt(TILE - 1);
    c.rect(x, rng.nextRange(1, 3), 2, 1, GRASS.light);
    c.rect(rng.nextInt(TILE - 1), rng.nextRange(3, 5), 2, 1, GRASS.shade);
  }
  const last = TILE - 1;
  if ((mask & EdgeBit.E) !== 0) {
    for (let y = 0; y <= depthAt(last); y++) {
      c.set(last, y, GRASS.shade);
      c.set(last - 1, y, GRASS.base);
    }
  }
  if ((mask & EdgeBit.W) !== 0) for (let y = 0; y <= depthAt(0); y++) c.set(0, y, GRASS.light);
}

export interface TerrainMaterial {
  /** Nama dasar frame, mis. tiles/dirt. */
  readonly sprite: string;
  readonly edges: Ramp;
  readonly body: (p: Palette, variant: number) => PixelCanvas;
  readonly grassCap: boolean;
}

export const TERRAIN_MATERIALS: readonly TerrainMaterial[] = [
  { sprite: 'tiles/dirt', edges: DIRT, body: (p, v) => dirtBody(p, v, false), grassCap: false },
  { sprite: 'tiles/grass', edges: DIRT, body: (p, v) => dirtBody(p, v + 5, true), grassCap: true },
  { sprite: 'tiles/stone', edges: STONE, body: (p, v) => stoneBody(p, v), grassCap: false },
];

export function buildTerrainFrames(p: Palette): Record<string, PixelCanvas> {
  const frames: Record<string, PixelCanvas> = {};
  for (const material of TERRAIN_MATERIALS) {
    for (let mask = 0; mask < 16; mask++) {
      const variants = mask === 0 ? AUTOTILE_VARIANTS : 1;
      for (let v = 0; v < variants; v++) {
        const c = material.body(p, v);
        if (material.grassCap && (mask & EdgeBit.N) !== 0) applyGrassCap(c, mask, v);
        applyEdges(c, mask, material.edges);
        if (material.grassCap && (mask & EdgeBit.N) !== 0) {
          // pastikan lip atas tetap warna rumput terang setelah tepi diterapkan
          for (let x = 0; x < TILE; x++) if (c.get(x, 0) !== null) c.set(x, 0, GRASS.light);
        }
        frames[terrainFrameName(material.sprite, mask, v)] = c;
      }
    }
  }
  return frames;
}

/** Overlay retak 32x32 untuk progres Punch (4 tingkat). */
export function buildCrackFrames(p: Palette): Record<string, PixelCanvas> {
  const frames: Record<string, PixelCanvas> = {};
  const rng = SeededRng.fromSeed('cracks');
  const paths: [number, number, number, number][][] = [];
  const branches = (count: number): [number, number, number, number][] => {
    const list: [number, number, number, number][] = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rng.next() * 0.6;
      const len = rng.nextRange(7, 13);
      list.push([
        16,
        16,
        Math.round(16 + Math.cos(angle) * len),
        Math.round(16 + Math.sin(angle) * len),
      ]);
    }
    return list;
  };
  const all = branches(7);
  for (let stage = 0; stage < 4; stage++) paths.push(all.slice(0, 2 + stage * 2));
  paths.forEach((segments, stage) => {
    const c = new PixelCanvas(TILE, TILE, p);
    for (const [x0, y0, x1, y1] of segments) {
      const midX = Math.round((x0 + x1) / 2) + rng.nextRange(-2, 2);
      const midY = Math.round((y0 + y1) / 2) + rng.nextRange(-2, 2);
      c.stroke(x0, y0, midX, midY, 'outline');
      c.stroke(midX, midY, x1, y1, 'outline');
    }
    frames[`tiles/crack/${stage}`] = c;
  });
  return frames;
}
