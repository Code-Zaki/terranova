import { describe, expect, it } from 'vitest';
import { terrainFrameName } from '../../src/data/atlasNames';
import { PALETTE_PATH } from '../../tools/assets/build';
import type { PixelCanvas } from '../../tools/assets/lib/canvas';
import { Palette } from '../../tools/assets/lib/palette';
import { buildHills } from '../../tools/assets/sprites/background';
import { buildCharacterFrames } from '../../tools/assets/sprites/character';
import { buildCrackFrames, buildTerrainFrames } from '../../tools/assets/sprites/terrain';
import { buildTreeFrames } from '../../tools/assets/sprites/trees';

const palette = Palette.load(PALETTE_PATH);
const terrain = buildTerrainFrames(palette);

/** Fraksi pasangan piksel bertetangga yang berbeda warna. */
function diffRate(tile: PixelCanvas, axis: 'x' | 'y', a: number, b: number): number {
  let diff = 0;
  const n = axis === 'x' ? tile.height : tile.width;
  for (let i = 0; i < n; i++) {
    const p = axis === 'x' ? tile.get(a, i) : tile.get(i, a);
    const q = axis === 'x' ? tile.get(b, i) : tile.get(i, b);
    if (p !== q) diff++;
  }
  return diff / n;
}

function interiorRate(tile: PixelCanvas, axis: 'x' | 'y'): number {
  const size = axis === 'x' ? tile.width : tile.height;
  let sum = 0;
  for (let c = 0; c < size - 1; c++) sum += diffRate(tile, axis, c, c + 1);
  return sum / (size - 1);
}

describe('terrain seamless (tanpa garis kisi)', () => {
  for (const sprite of ['tiles/dirt', 'tiles/grass', 'tiles/stone']) {
    it(`${sprite}: sambungan antar tile sama tidak mencolok dengan bagian dalam tile (bukan bevel)`, () => {
      let seam = 0;
      let interior = 0;
      let count = 0;
      for (let v = 0; v < 3; v++) {
        const tile = terrain[terrainFrameName(sprite, 0, v)] as PixelCanvas;
        for (const axis of ['x', 'y'] as const) {
          const edge = diffRate(tile, axis, 31, 0);
          // tile berbevel memiliki sambungan hampir 100% berbeda; batas mutlak mencegahnya
          expect(edge, `varian ${v} sumbu ${axis}`).toBeLessThanOrEqual(0.6);
          seam += edge;
          interior += interiorRate(tile, axis);
          count++;
        }
      }
      expect(seam / count).toBeLessThanOrEqual((interior / count) * 1.25 + 0.05);
    });
  }

  it('tile interior tidak memiliki tepi gelap/terang sendiri (bukan bevel)', () => {
    for (const sprite of ['tiles/dirt', 'tiles/stone']) {
      const tile = terrain[terrainFrameName(sprite, 0, 0)] as PixelCanvas;
      const col = (x: number): Set<string | null> =>
        new Set(Array.from({ length: 32 }, (_, y) => tile.get(x, y)));
      expect(col(0).size).toBeGreaterThan(1);
      expect([...col(0)].filter((k) => k?.endsWith('_0')).length).toBeLessThanOrEqual(1);
    }
  });

  it('tile interior buram penuh; tepi terbuka memberi bayangan dan sudut membulat', () => {
    const interior = terrain[terrainFrameName('tiles/dirt', 0, 0)] as PixelCanvas;
    expect(interior.get(0, 0)).not.toBeNull();
    expect(interior.get(31, 31)).not.toBeNull();
    const corner = terrain[terrainFrameName('tiles/dirt', 1 | 2, 0)] as PixelCanvas;
    expect(corner.get(31, 0)).toBeNull();
    const top = terrain[terrainFrameName('tiles/dirt', 1, 0)] as PixelCanvas;
    expect(top.get(16, 0)).toBe('dirt_3');
    const bottom = terrain[terrainFrameName('tiles/dirt', 4, 0)] as PixelCanvas;
    expect(bottom.get(16, 31)).toBe('dirt_0');
  });

  it('rumput: tutup hanya muncul bila sisi atas terbuka, setebal sekitar 6-7 px, dan tersambung antar tile', () => {
    const capped = terrain[terrainFrameName('tiles/grass', 1, 0)] as PixelCanvas;
    const covered = terrain[terrainFrameName('tiles/grass', 0, 0)] as PixelCanvas;
    const depth = (t: PixelCanvas, x: number): number => {
      let d = 0;
      while (d < 32 && (t.get(x, d)?.startsWith('grass_') ?? false)) d++;
      return d;
    };
    for (let x = 0; x < 32; x++) {
      expect(depth(capped, x)).toBeGreaterThanOrEqual(4);
      expect(depth(capped, x)).toBeLessThanOrEqual(9);
      expect(depth(covered, x)).toBe(0);
    }
    expect(Math.abs(depth(capped, 31) - depth(capped, 0))).toBeLessThanOrEqual(2);
  });

  it('seluruh 16 mask tersedia per material dan tidak kosong', () => {
    for (const sprite of ['tiles/dirt', 'tiles/grass', 'tiles/stone']) {
      for (let mask = 0; mask < 16; mask++) {
        const tile = terrain[terrainFrameName(sprite, mask, 0)] as PixelCanvas;
        expect(tile.distinctColors()).toBeGreaterThan(2);
      }
    }
  });
});

describe('anggaran warna dan outline', () => {
  it('terrain memakai paling banyak 8 warna per sprite', () => {
    for (const [name, tile] of Object.entries({ ...terrain, ...buildCrackFrames(palette) })) {
      expect(tile.distinctColors(), name).toBeLessThanOrEqual(8);
    }
  });

  it('lapisan karakter dan pohon memakai paling banyak 12 warna', () => {
    for (const [name, c] of Object.entries({
      ...buildCharacterFrames(palette),
      ...buildTreeFrames(palette),
    })) {
      expect(c.distinctColors(), name).toBeLessThanOrEqual(12);
    }
  });

  it('objek beroutline tertutup: piksel isi yang berbatasan dengan transparan hanyalah outline', () => {
    const open: string[] = [];
    const check = (name: string, c: PixelCanvas): void => {
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          const key = c.get(x, y);
          if (key === null || key === 'outline') continue;
          const nbs: [number, number][] = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1],
          ];
          for (const [nx, ny] of nbs) {
            const inside = nx >= 0 && ny >= 0 && nx < c.width && ny < c.height;
            if (inside && c.get(nx, ny) === null) open.push(`${name} (${x},${y})`);
          }
        }
      }
    };
    for (const [name, c] of Object.entries(buildCharacterFrames(palette))) {
      if (!name.endsWith('/face')) check(name, c);
    }
    for (const [name, c] of Object.entries(buildTreeFrames(palette))) check(name, c);
    expect(open.slice(0, 5)).toEqual([]);
  });
});

describe('latar berlapis', () => {
  it('lapisan bukit dapat diulang horizontal: tinggi permukaan di tepi kiri dan kanan menyambung', () => {
    const { far, near } = buildHills(palette);
    for (const hills of [far, near]) {
      const top = (x: number): number => {
        let y = 0;
        while (y < hills.height && hills.get(x, y) === null) y++;
        return y;
      };
      let maxStep = 0;
      for (let x = 1; x < hills.width; x++)
        maxStep = Math.max(maxStep, Math.abs(top(x) - top(x - 1)));
      // sambungan kanan-ke-kiri tidak lebih curam daripada langkah terbesar di dalam lapisan
      expect(Math.abs(top(0) - top(hills.width - 1))).toBeLessThanOrEqual(maxStep);
      expect(hills.width).toBe(256);
    }
  });
});
