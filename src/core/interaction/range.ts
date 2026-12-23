import { type Bounds, boundsContains } from '../world/bounds';

export interface TileRef {
  readonly tx: number;
  readonly ty: number;
}

export interface RangeConfig {
  readonly rangeX: number;
  readonly rangeY: number;
}

export type PunchPose = 'h' | 'up' | 'down';

/**
 * Tile jangkar: tile yang berisi titik tengah hitbox pada setengah tingginya.
 * (x, y) = tengah bawah (kaki) dalam piksel dunia.
 */
export function anchorTile(body: { x: number; y: number; h: number }, tile: number): TileRef {
  return { tx: Math.floor(body.x / tile), ty: Math.floor((body.y - body.h / 2) / tile) };
}

/** Jangkauan berbasis selisih tile (persegi panjang rangeX x rangeY), bukan jarak piksel. */
export function isTileInRange(anchor: TileRef, target: TileRef, range: RangeConfig): boolean {
  return (
    Math.abs(target.tx - anchor.tx) <= range.rangeX &&
    Math.abs(target.ty - anchor.ty) <= range.rangeY
  );
}

/** Semua tile dalam jangkauan yang berada di dalam batas dunia, urut baris lalu kolom. */
export function tilesInRange(anchor: TileRef, range: RangeConfig, bounds: Bounds): TileRef[] {
  const result: TileRef[] = [];
  for (let ty = anchor.ty - range.rangeY; ty <= anchor.ty + range.rangeY; ty++) {
    for (let tx = anchor.tx - range.rangeX; tx <= anchor.tx + range.rangeX; tx++) {
      if (boundsContains(bounds, tx, ty)) result.push({ tx, ty });
    }
  }
  return result;
}

/** Pose Punch menurut posisi target relatif terhadap jangkar. */
export function punchPose(anchor: TileRef, target: TileRef): PunchPose {
  const dx = target.tx - anchor.tx;
  const dy = target.ty - anchor.ty;
  if (dy < 0 && -dy > Math.abs(dx)) return 'up';
  if (dy > 0 && dy > Math.abs(dx)) return 'down';
  return 'h';
}

/** Arah hadap menuju target; bila sekolom, arah hadap saat ini dipertahankan. */
export function facingToward(anchor: TileRef, target: TileRef, current: 1 | -1): 1 | -1 {
  const dx = target.tx - anchor.tx;
  if (dx > 0) return 1;
  if (dx < 0) return -1;
  return current;
}
