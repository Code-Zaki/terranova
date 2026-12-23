import type { GameConfig } from '../../config/types';
import { SeededRng } from '../sim/rng';
import { boundsFromSize } from './bounds';
import { Layer, TILE_AIR, TileGrid } from './tileGrid';

export interface WorldGenIds {
  readonly dirt: number;
  readonly grass: number;
  readonly stone: number;
}

export interface DecorInstance {
  readonly species: string;
  /** Tengah bawah pohon dalam piksel dunia (permukaan tanah). */
  readonly x: number;
  readonly y: number;
}

export interface GeneratedWorld {
  readonly grid: TileGrid;
  /** Baris tile permukaan (grass) untuk tiap kolom, indeks 0 = kolom 0. */
  readonly surfaceRows: readonly number[];
  readonly spawn: { readonly x: number; readonly y: number };
  readonly decor: readonly DecorInstance[];
}

export const TREE_SPECIES = ['bulat_hijau', 'cemara', 'akasia_emas'] as const;

/** Dunia awal yang deterministik (bukan acak per sesi) dari seed tetap. */
export function generateWorld(
  config: GameConfig,
  ids: WorldGenIds,
  seed: string = 'terranova-start',
): GeneratedWorld {
  const { width, height } = config.world.initial;
  const tile = config.tileSize;
  const rng = SeededRng.fromSeed(seed);
  const grid = new TileGrid({
    chunkSize: config.chunkSize,
    bounds: boundsFromSize(width, height),
  });

  const base = Math.round(height * 0.58);
  const phase1 = rng.next() * Math.PI * 2;
  const phase2 = rng.next() * Math.PI * 2;
  const rows: number[] = [];
  for (let x = 0; x < width; x++) {
    const raw = base + 3 * Math.sin(x * 0.11 + phase1) + 2 * Math.sin(x * 0.29 + phase2);
    let row = Math.round(raw);
    const prev = rows[x - 1];
    if (prev !== undefined) row = Math.max(prev - 1, Math.min(prev + 1, row));
    rows.push(Math.max(8, Math.min(height - 12, row)));
  }

  for (let x = 0; x < width; x++) {
    const top = rows[x] as number;
    for (let y = top; y < height; y++) {
      let id: number;
      if (y === top) id = ids.grass;
      else if (y <= top + 4) id = rng.chance(0.04) && y > top + 1 ? ids.stone : ids.dirt;
      else id = ids.stone;
      grid.setTile(Layer.Foreground, x, y, id);
    }
  }
  grid.clearDirty();

  const decor: DecorInstance[] = [];
  const spawnCol = Math.floor(width / 2);
  let lastTree = -10;
  for (let x = 3; x < width - 3; x++) {
    const here = rows[x] as number;
    const flat = rows[x - 1] === here && rows[x + 1] === here;
    if (!flat || x - lastTree < 6 || Math.abs(x - spawnCol) <= 2) continue;
    if (!rng.chance(0.35)) continue;
    decor.push({ species: rng.pick(TREE_SPECIES), x: (x + 0.5) * tile, y: here * tile });
    lastTree = x;
  }

  const spawnRow = rows[spawnCol] as number;
  return {
    grid,
    surfaceRows: rows,
    spawn: { x: (spawnCol + 0.5) * tile, y: spawnRow * tile },
    decor,
  };
}

export { TILE_AIR };
