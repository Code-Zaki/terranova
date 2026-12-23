import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/config';
import { EdgeBit, edgeMask, variantIndex } from '../../src/core/world/autotile';
import { BlockTable } from '../../src/core/world/blockTable';
import { boundsFromSize } from '../../src/core/world/bounds';
import { Layer, TileGrid } from '../../src/core/world/tileGrid';
import { generateWorld } from '../../src/core/world/worldGen';

const ids = { dirt: 1, grass: 2, stone: 3 };
const table = new BlockTable(
  new Map(
    [1, 2, 3].map((id) => [
      id,
      { itemId: `b${id}`, solidity: 'solid' as const, hitsToBreak: 3, dropItemId: `b${id}` },
    ]),
  ),
);

describe('dunia awal', () => {
  const world = generateWorld(DEFAULT_CONFIG, ids);

  it('ukuran tetap 100x60 dan deterministik (bukan acak per sesi)', () => {
    expect(world.grid.bounds).toEqual(boundsFromSize(100, 60));
    const again = generateWorld(DEFAULT_CONFIG, ids);
    expect(again.surfaceRows).toEqual(world.surfaceRows);
    expect(again.decor).toEqual(world.decor);
    for (let x = 0; x < 100; x += 7) {
      for (let y = 0; y < 60; y += 5) {
        expect(again.grid.getTile(Layer.Foreground, x, y)).toBe(
          world.grid.getTile(Layer.Foreground, x, y),
        );
      }
    }
  });

  it('permukaan landai (selisih antar kolom <= 1) dan tersusun rumput, tanah, batu', () => {
    const rows = world.surfaceRows;
    for (let x = 1; x < rows.length; x++) {
      expect(Math.abs((rows[x] as number) - (rows[x - 1] as number))).toBeLessThanOrEqual(1);
    }
    const x = 40;
    const top = rows[x] as number;
    expect(world.grid.getTile(Layer.Foreground, x, top - 1)).toBe(0);
    expect(world.grid.getTile(Layer.Foreground, x, top)).toBe(ids.grass);
    expect(world.grid.getTile(Layer.Foreground, x, top + 1)).toBe(ids.dirt);
    expect(world.grid.getTile(Layer.Foreground, x, 59)).toBe(ids.stone);
  });

  it('titik muncul di atas tanah dan pohon berdiri di permukaan datar', () => {
    const col = Math.floor(world.spawn.x / 32);
    expect(world.spawn.y).toBe((world.surfaceRows[col] as number) * 32);
    expect(world.decor.length).toBeGreaterThan(3);
    for (const tree of world.decor) {
      const c = Math.floor(tree.x / 32);
      expect(tree.y).toBe((world.surfaceRows[c] as number) * 32);
      expect(world.surfaceRows[c - 1]).toBe(world.surfaceRows[c]);
      expect(world.surfaceRows[c + 1]).toBe(world.surfaceRows[c]);
    }
  });

  it('dunia baru tidak berstatus dirty (siap disimpan sebagai baseline)', () => {
    expect(world.grid.dirtyChunks()).toHaveLength(0);
  });
});

describe('autotile', () => {
  const grid = new TileGrid({ chunkSize: 20, bounds: boundsFromSize(100, 60) });
  const set = (x: number, y: number): void => void grid.setTile(Layer.Foreground, x, y, 1);

  it('tile sendirian terbuka di keempat sisi (mask 15)', () => {
    set(10, 10);
    expect(edgeMask(grid, table, 10, 10)).toBe(15);
  });

  it('blok terkubur tertutup (mask 0) dan tepi dilaporkan per arah', () => {
    for (let y = 20; y <= 22; y++) for (let x = 20; x <= 22; x++) set(x, y);
    expect(edgeMask(grid, table, 21, 21)).toBe(0);
    expect(edgeMask(grid, table, 21, 20)).toBe(EdgeBit.N);
    expect(edgeMask(grid, table, 22, 21)).toBe(EdgeBit.E);
    expect(edgeMask(grid, table, 21, 22)).toBe(EdgeBit.S);
    expect(edgeMask(grid, table, 20, 21)).toBe(EdgeBit.W);
    expect(edgeMask(grid, table, 20, 20)).toBe(EdgeBit.N | EdgeBit.W);
  });

  it('batas dunia dianggap tertutup', () => {
    set(0, 30);
    expect(edgeMask(grid, table, 0, 30) & EdgeBit.W).toBe(0);
    set(50, 0);
    expect(edgeMask(grid, table, 50, 0) & EdgeBit.N).toBe(0);
  });

  it('varian deterministik, merata, dan hanya bergantung pada koordinat', () => {
    expect(variantIndex(5, 9, 3)).toBe(variantIndex(5, 9, 3));
    const counts = [0, 0, 0];
    for (let x = 0; x < 100; x++) for (let y = 0; y < 60; y++) counts[variantIndex(x, y, 3)]!++;
    for (const c of counts) expect(c).toBeGreaterThan(1500);
    expect(variantIndex(-5, -9, 3)).toBeGreaterThanOrEqual(0);
  });
});
