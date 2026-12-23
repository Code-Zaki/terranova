import type { BlockTable } from './blockTable';
import { Layer, type TileGrid } from './tileGrid';

/** Bit tepi: set bila tetangga pada arah itu terbuka (bukan blok padat). */
export const EdgeBit = { N: 1, E: 2, S: 4, W: 8 } as const;
export const EDGE_MASK_COUNT = 16;

/**
 * Mask 4 tetangga untuk memilih frame autotile. Tile di luar batas dunia
 * dianggap tertutup agar tepi dunia tidak menampilkan bayangan tepi.
 */
export function edgeMask(grid: TileGrid, blocks: BlockTable, x: number, y: number): number {
  const open = (tx: number, ty: number): boolean => {
    if (!grid.inBounds(tx, ty)) return false;
    return blocks.solidity(grid.getTile(Layer.Foreground, tx, ty)) !== 'solid';
  };
  return (
    (open(x, y - 1) ? EdgeBit.N : 0) |
    (open(x + 1, y) ? EdgeBit.E : 0) |
    (open(x, y + 1) ? EdgeBit.S : 0) |
    (open(x - 1, y) ? EdgeBit.W : 0)
  );
}

/** Varian deterministik untuk tile interior, dari hash koordinat (tanpa RNG). */
export function variantIndex(x: number, y: number, variants: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) % variants;
}
