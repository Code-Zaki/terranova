export type ScaleMode = 'integer' | 'fractional';

/**
 * Skala scene uji agar muat di viewport. 'fractional' memakai skala pas penuh
 * (bisa pecahan), 'integer' dibulatkan ke bawah (minimal 1).
 */
export function computeSceneScale(
  viewportWidth: number,
  viewportHeight: number,
  nativeWidth: number,
  nativeHeight: number,
  mode: ScaleMode,
): number {
  const fit = Math.min(viewportWidth / nativeWidth, viewportHeight / nativeHeight);
  if (!(fit > 0)) return 1;
  return mode === 'fractional' ? fit : Math.max(1, Math.floor(fit));
}

/** Membulatkan koordinat CSS ke piksel perangkat agar tepi tile tetap tajam. */
export function snapToDevicePixel(value: number, resolution: number): number {
  return Math.round(value * resolution) / resolution;
}
