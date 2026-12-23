import { describe, expect, it } from 'vitest';
import {
  CHUNK_COORD_MAX,
  CHUNK_COORD_MIN,
  chunkKey,
  chunkKeyToCoord,
  chunkOrigin,
  floorDiv,
  localIndex,
  posMod,
  tileToChunk,
  tileToLocal,
} from '../../src/core/world/coords';

describe('koordinat chunk', () => {
  it('floorDiv dan posMod benar untuk angka negatif', () => {
    expect(floorDiv(-1, 20)).toBe(-1);
    expect(floorDiv(-20, 20)).toBe(-1);
    expect(floorDiv(-21, 20)).toBe(-2);
    expect(posMod(-1, 20)).toBe(19);
    expect(posMod(-20, 20)).toBe(0);
    expect(posMod(41, 20)).toBe(1);
  });

  it('tileToChunk dan tileToLocal konsisten di sekitar nol', () => {
    expect(tileToChunk(0, 0, 20)).toEqual({ cx: 0, cy: 0 });
    expect(tileToChunk(19, 19, 20)).toEqual({ cx: 0, cy: 0 });
    expect(tileToChunk(20, 20, 20)).toEqual({ cx: 1, cy: 1 });
    expect(tileToChunk(-1, -1, 20)).toEqual({ cx: -1, cy: -1 });
    expect(tileToLocal(-1, -1, 20)).toEqual({ lx: 19, ly: 19 });
    expect(tileToLocal(-20, -21, 20)).toEqual({ lx: 0, ly: 19 });
  });

  it('tile -> (chunk, lokal) -> tile adalah bolak-balik untuk koordinat negatif dan positif', () => {
    for (const x of [-61, -40, -21, -20, -1, 0, 1, 19, 20, 99, 299]) {
      for (const y of [-41, -20, -1, 0, 59, 60, 179]) {
        const { cx, cy } = tileToChunk(x, y, 20);
        const { lx, ly } = tileToLocal(x, y, 20);
        const origin = chunkOrigin(cx, cy, 20);
        expect(origin.x + lx).toBe(x);
        expect(origin.y + ly).toBe(y);
        expect(localIndex(lx, ly, 20)).toBeLessThan(400);
      }
    }
  });

  it('chunkKey unik dan bolak-balik untuk koordinat bertanda', () => {
    const seen = new Set<number>();
    for (let cx = -5; cx <= 20; cx++) {
      for (let cy = -5; cy <= 12; cy++) {
        const key = chunkKey(cx, cy);
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        expect(chunkKeyToCoord(key)).toEqual({ cx, cy });
      }
    }
    expect(chunkKeyToCoord(chunkKey(CHUNK_COORD_MIN, CHUNK_COORD_MAX))).toEqual({
      cx: CHUNK_COORD_MIN,
      cy: CHUNK_COORD_MAX,
    });
  });

  it('chunkKey menolak koordinat di luar rentang atau tidak bulat', () => {
    expect(() => chunkKey(CHUNK_COORD_MAX + 1, 0)).toThrow(RangeError);
    expect(() => chunkKey(0, CHUNK_COORD_MIN - 1)).toThrow(RangeError);
    expect(() => chunkKey(0.5, 0)).toThrow(RangeError);
  });
});
