import { describe, expect, it } from 'vitest';
import { boundsFromSize, isChunkAligned } from '../../src/core/world/bounds';
import { Layer, OUT_OF_BOUNDS, TILE_AIR, TileGrid } from '../../src/core/world/tileGrid';

const grid = (width = 100, height = 60, ox = 0, oy = 0) =>
  new TileGrid({ chunkSize: 20, bounds: boundsFromSize(width, height, ox, oy) });

describe('TileGrid', () => {
  it('dunia awal 100x60 = 5x3 chunk dan awalnya kosong tanpa alokasi', () => {
    const g = grid();
    expect(g.chunkCoordsInBounds()).toHaveLength(15);
    expect(g.chunkCount).toBe(0);
    expect(g.getTile(Layer.Foreground, 50, 30)).toBe(TILE_AIR);
  });

  it('menulis dan membaca tile pada dua layer secara terpisah', () => {
    const g = grid();
    expect(g.setTile(Layer.Foreground, 10, 5, 7)).toBe(true);
    expect(g.setTile(Layer.Background, 10, 5, 9)).toBe(true);
    expect(g.getTile(Layer.Foreground, 10, 5)).toBe(7);
    expect(g.getTile(Layer.Background, 10, 5)).toBe(9);
    expect(g.chunkCount).toBe(1);
  });

  it('di luar batas: getTile = OUT_OF_BOUNDS dan setTile ditolak', () => {
    const g = grid();
    for (const [x, y] of [
      [-1, 0],
      [0, -1],
      [100, 0],
      [0, 60],
    ] as const) {
      expect(g.getTile(Layer.Foreground, x, y)).toBe(OUT_OF_BOUNDS);
      expect(g.setTile(Layer.Foreground, x, y, 1)).toBe(false);
    }
    expect(g.chunkCount).toBe(0);
  });

  it('menolak id tidak valid dan koordinat tidak bulat', () => {
    const g = grid();
    expect(g.setTile(Layer.Foreground, 1, 1, -1)).toBe(false);
    expect(g.setTile(Layer.Foreground, 1, 1, 70000)).toBe(false);
    expect(g.setTile(Layer.Foreground, 1, 1, 1.5)).toBe(false);
    expect(g.setTile(Layer.Foreground, 1.5, 1, 1)).toBe(false);
  });

  it('menulis udara pada chunk yang belum ada tidak mengalokasikan chunk', () => {
    const g = grid();
    expect(g.setTile(Layer.Foreground, 3, 3, TILE_AIR)).toBe(true);
    expect(g.chunkCount).toBe(0);
  });

  it('batas dengan koordinat negatif bekerja (siap untuk ekspansi ke kiri/atas)', () => {
    const g = grid(120, 80, -20, -20);
    expect(isChunkAligned(g.bounds, 20)).toBe(true);
    expect(g.setTile(Layer.Foreground, -20, -20, 3)).toBe(true);
    expect(g.setTile(Layer.Foreground, -1, -1, 4)).toBe(true);
    expect(g.getTile(Layer.Foreground, -20, -20)).toBe(3);
    expect(g.getTile(Layer.Foreground, -1, -1)).toBe(4);
    expect(g.getTile(Layer.Foreground, -21, 0)).toBe(OUT_OF_BOUNDS);
    expect(g.chunkAt(-1, -1)?.cx).toBe(-1);
    expect(g.chunkAt(-1, -1)?.cy).toBe(-1);
  });

  it('tile pada koordinat positif tidak terpengaruh batas negatif (koordinat stabil)', () => {
    const small = grid(100, 60);
    const grown = grid(120, 60, -20, 0);
    small.setTile(Layer.Foreground, 42, 17, 5);
    grown.setTile(Layer.Foreground, 42, 17, 5);
    expect(small.getTile(Layer.Foreground, 42, 17)).toBe(grown.getTile(Layer.Foreground, 42, 17));
  });

  it('melacak dirty per chunk dan version', () => {
    const g = grid();
    g.setTile(Layer.Foreground, 1, 1, 2);
    g.setTile(Layer.Foreground, 45, 1, 2);
    expect(g.dirtyChunks().map((c) => [c.cx, c.cy])).toEqual([
      [0, 0],
      [2, 0],
    ]);
    const chunk = g.chunkAt(1, 1);
    const before = chunk?.version ?? 0;
    g.clearDirty();
    expect(g.dirtyChunks()).toHaveLength(0);
    g.setTile(Layer.Foreground, 1, 1, 2);
    expect(chunk?.version).toBe(before);
    expect(g.dirtyChunks()).toHaveLength(0);
    g.setTile(Layer.Foreground, 1, 1, 3);
    expect(chunk?.version).toBe(before + 1);
    expect(g.dirtyChunks()).toHaveLength(1);
  });

  it('urutan chunks() deterministik menurut (cy, cx)', () => {
    const g = grid();
    g.setTile(Layer.Foreground, 99, 59, 1);
    g.setTile(Layer.Foreground, 0, 0, 1);
    g.setTile(Layer.Foreground, 99, 0, 1);
    expect(g.chunks().map((c) => [c.cx, c.cy])).toEqual([
      [0, 0],
      [4, 0],
      [4, 2],
    ]);
  });

  it('menyimpan meta jarang per tile', () => {
    const g = grid();
    expect(g.setTileMeta(Layer.Foreground, 5, 5, { plantedAtMs: 1000, stage: 2 })).toBe(true);
    expect(g.getTileMeta(Layer.Foreground, 5, 5)).toEqual({ plantedAtMs: 1000, stage: 2 });
    expect(g.getTileMeta(Layer.Background, 5, 5)).toBeUndefined();
    expect(g.deleteTileMeta(Layer.Foreground, 5, 5)).toBe(true);
    expect(g.getTileMeta(Layer.Foreground, 5, 5)).toBeUndefined();
    expect(g.setTileMeta(Layer.Foreground, 500, 5, {})).toBe(false);
  });

  it('menolak batas yang tidak sejajar chunk atau kosong', () => {
    expect(() => grid(110, 60)).toThrow(RangeError);
    expect(() => grid(100, 60, 5, 0)).toThrow(RangeError);
    expect(() => new TileGrid({ chunkSize: 20, bounds: boundsFromSize(0, 20) })).toThrow(
      RangeError,
    );
  });

  it('dunia maksimum 300x180 = 15x9 chunk', () => {
    expect(grid(300, 180).chunkCoordsInBounds()).toHaveLength(135);
  });
});
