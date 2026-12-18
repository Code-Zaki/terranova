/** Batas dunia dalam koordinat tile. min inklusif, max eksklusif. Koordinat boleh negatif. */
export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function boundsFromSize(width: number, height: number, originX = 0, originY = 0): Bounds {
  return { minX: originX, minY: originY, maxX: originX + width, maxY: originY + height };
}

export const boundsWidth = (b: Bounds): number => b.maxX - b.minX;
export const boundsHeight = (b: Bounds): number => b.maxY - b.minY;

export function boundsContains(b: Bounds, x: number, y: number): boolean {
  return x >= b.minX && x < b.maxX && y >= b.minY && y < b.maxY;
}

export function isChunkAligned(b: Bounds, chunkSize: number): boolean {
  return [b.minX, b.minY, b.maxX, b.maxY].every((v) => Number.isInteger(v) && v % chunkSize === 0);
}

export function assertValidBounds(b: Bounds, chunkSize: number): void {
  if (!(b.maxX > b.minX) || !(b.maxY > b.minY)) {
    throw new RangeError('Batas dunia harus memiliki lebar dan tinggi > 0.');
  }
  if (!isChunkAligned(b, chunkSize)) {
    throw new RangeError(`Batas dunia harus kelipatan chunkSize (${chunkSize}).`);
  }
}

/** Rentang chunk yang menutupi batas; max chunk inklusif. */
export function chunkRange(
  b: Bounds,
  chunkSize: number,
): { minCx: number; minCy: number; maxCx: number; maxCy: number } {
  return {
    minCx: Math.floor(b.minX / chunkSize),
    minCy: Math.floor(b.minY / chunkSize),
    maxCx: Math.ceil(b.maxX / chunkSize) - 1,
    maxCy: Math.ceil(b.maxY / chunkSize) - 1,
  };
}
