import { describe, expect, it } from 'vitest';
import {
  anchorTile,
  facingToward,
  isTileInRange,
  punchPose,
  tilesInRange,
} from '../../src/core/interaction/range';
import { boundsFromSize } from '../../src/core/world/bounds';

const range = { rangeX: 3, rangeY: 2 };

describe('tile jangkar', () => {
  it('memakai titik tengah hitbox pada setengah tinggi', () => {
    // berdiri di atas tanah baris 20 (y = 640): titik tengah y = 640 - 22 = 618 -> baris 19
    expect(anchorTile({ x: 100, y: 640, h: 44 }, 32)).toEqual({ tx: 3, ty: 19 });
    expect(anchorTile({ x: 96, y: 640, h: 44 }, 32)).toEqual({ tx: 3, ty: 19 });
    expect(anchorTile({ x: 95.9, y: 640, h: 44 }, 32)).toEqual({ tx: 2, ty: 19 });
  });

  it('benar untuk koordinat negatif', () => {
    expect(anchorTile({ x: -1, y: -1, h: 44 }, 32)).toEqual({ tx: -1, ty: -1 });
    expect(anchorTile({ x: -33, y: -40, h: 44 }, 32)).toEqual({ tx: -2, ty: -2 });
  });
});

describe('jangkauan grid', () => {
  const anchor = { tx: 10, ty: 10 };

  it('tepat di tepi jangkauan masuk, satu tile di luar tidak', () => {
    expect(isTileInRange(anchor, { tx: 13, ty: 10 }, range)).toBe(true);
    expect(isTileInRange(anchor, { tx: 7, ty: 10 }, range)).toBe(true);
    expect(isTileInRange(anchor, { tx: 14, ty: 10 }, range)).toBe(false);
    expect(isTileInRange(anchor, { tx: 6, ty: 10 }, range)).toBe(false);
    expect(isTileInRange(anchor, { tx: 10, ty: 12 }, range)).toBe(true);
    expect(isTileInRange(anchor, { tx: 10, ty: 8 }, range)).toBe(true);
    expect(isTileInRange(anchor, { tx: 10, ty: 13 }, range)).toBe(false);
    expect(isTileInRange(anchor, { tx: 13, ty: 12 }, range)).toBe(true);
    expect(isTileInRange(anchor, { tx: 14, ty: 13 }, range)).toBe(false);
  });

  it('berbasis tile, bukan jarak piksel (sudut persegi panjang termasuk)', () => {
    expect(isTileInRange({ tx: -1, ty: -1 }, { tx: -4, ty: 1 }, range)).toBe(true);
    expect(isTileInRange({ tx: -1, ty: -1 }, { tx: -5, ty: 1 }, range)).toBe(false);
  });

  it('tilesInRange: 7x5 = 35 tile dan dipotong oleh batas dunia', () => {
    const bounds = boundsFromSize(100, 60);
    expect(tilesInRange(anchor, range, bounds)).toHaveLength(35);
    const nearEdge = tilesInRange({ tx: 0, ty: 0 }, range, bounds);
    expect(nearEdge).toHaveLength(4 * 3);
    expect(nearEdge.every((t) => t.tx >= 0 && t.ty >= 0)).toBe(true);
  });

  it('daftar tile sama persis dengan isTileInRange (grid debug = aturan validasi)', () => {
    const bounds = boundsFromSize(100, 60);
    const listed = new Set(tilesInRange(anchor, range, bounds).map((t) => `${t.tx},${t.ty}`));
    for (let ty = 0; ty < 30; ty++) {
      for (let tx = 0; tx < 30; tx++) {
        expect(listed.has(`${tx},${ty}`)).toBe(isTileInRange(anchor, { tx, ty }, range));
      }
    }
  });
});

describe('pose dan arah hadap', () => {
  const a = { tx: 10, ty: 10 };
  it('pose menurut posisi target', () => {
    expect(punchPose(a, { tx: 12, ty: 10 })).toBe('h');
    expect(punchPose(a, { tx: 11, ty: 11 })).toBe('h');
    expect(punchPose(a, { tx: 10, ty: 11 })).toBe('down');
    expect(punchPose(a, { tx: 10, ty: 8 })).toBe('up');
    expect(punchPose(a, { tx: 11, ty: 8 })).toBe('up');
    expect(punchPose(a, { tx: 8, ty: 9 })).toBe('h');
  });

  it('menghadap ke target; sekolom mempertahankan arah hadap', () => {
    expect(facingToward(a, { tx: 12, ty: 10 }, -1)).toBe(1);
    expect(facingToward(a, { tx: 8, ty: 10 }, 1)).toBe(-1);
    expect(facingToward(a, { tx: 10, ty: 11 }, -1)).toBe(-1);
    expect(facingToward(a, { tx: 10, ty: 11 }, 1)).toBe(1);
  });
});
