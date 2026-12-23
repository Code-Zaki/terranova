export interface ChunkCoord {
  readonly cx: number;
  readonly cy: number;
}

export interface LocalCoord {
  readonly lx: number;
  readonly ly: number;
}

/** Pembagian pembulatan ke bawah; benar untuk koordinat negatif. */
export function floorDiv(a: number, b: number): number {
  return Math.floor(a / b);
}

/** Sisa bagi non-negatif; benar untuk koordinat negatif. */
export function posMod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

export function tileToChunk(x: number, y: number, chunkSize: number): ChunkCoord {
  return { cx: floorDiv(x, chunkSize), cy: floorDiv(y, chunkSize) };
}

export function tileToLocal(x: number, y: number, chunkSize: number): LocalCoord {
  return { lx: posMod(x, chunkSize), ly: posMod(y, chunkSize) };
}

export function localIndex(lx: number, ly: number, chunkSize: number): number {
  return ly * chunkSize + lx;
}

export function chunkOrigin(cx: number, cy: number, chunkSize: number): { x: number; y: number } {
  return { x: cx * chunkSize, y: cy * chunkSize };
}

const KEY_OFFSET = 1 << 15;
const KEY_STRIDE = 1 << 16;
export const CHUNK_COORD_MIN = -KEY_OFFSET;
export const CHUNK_COORD_MAX = KEY_OFFSET - 1;

/** Kunci numerik unik untuk koordinat chunk bertanda, rentang -32768..32767. */
export function chunkKey(cx: number, cy: number): number {
  if (
    !Number.isInteger(cx) ||
    !Number.isInteger(cy) ||
    cx < CHUNK_COORD_MIN ||
    cx > CHUNK_COORD_MAX ||
    cy < CHUNK_COORD_MIN ||
    cy > CHUNK_COORD_MAX
  ) {
    throw new RangeError(`Koordinat chunk di luar rentang: (${cx}, ${cy}).`);
  }
  return (cx + KEY_OFFSET) * KEY_STRIDE + (cy + KEY_OFFSET);
}

export function chunkKeyToCoord(key: number): ChunkCoord {
  return { cx: Math.floor(key / KEY_STRIDE) - KEY_OFFSET, cy: (key % KEY_STRIDE) - KEY_OFFSET };
}
