export interface ViewConfig {
  readonly refRows: number;
  readonly minTilePx: number;
  readonly zoomMin: number;
  readonly zoomMax: number;
}

/** Skala dasar (1x): piksel CSS per piksel dunia agar refRows baris tile terlihat. */
export function baseScale(viewportHeightPx: number, view: ViewConfig, tileSize: number): number {
  return viewportHeightPx / (view.refRows * tileSize);
}

/**
 * Zoom minimum efektif: nilai terbesar dari zoomMin, batas ukuran tile minimum di layar,
 * dan batas agar tampilan tidak melebihi ukuran dunia. Tidak melampaui zoomMax.
 */
export function effectiveMinZoom(
  viewportWidthPx: number,
  viewportHeightPx: number,
  view: ViewConfig,
  tileSize: number,
  worldWidthPx: number,
  worldHeightPx: number,
): number {
  const base = baseScale(viewportHeightPx, view, tileSize);
  const byTile = view.minTilePx / (tileSize * base);
  const fit = Math.max(
    viewportWidthPx / (base * worldWidthPx),
    viewportHeightPx / (base * worldHeightPx),
  );
  return Math.min(view.zoomMax, Math.max(view.zoomMin, byTile, fit));
}

export function clampZoom(zoom: number, minZoom: number, maxZoom: number): number {
  return Math.max(minZoom, Math.min(maxZoom, zoom));
}

export interface WorldRectPx {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/**
 * Menjepit pusat kamera agar tampilan tetap di dalam dunia. Bila tampilan lebih besar
 * dari dunia pada suatu sumbu, kamera dipusatkan pada sumbu itu.
 */
export function clampCameraCenter(
  cx: number,
  cy: number,
  viewWorldW: number,
  viewWorldH: number,
  world: WorldRectPx,
): { x: number; y: number } {
  const clampAxis = (c: number, size: number, min: number, max: number): number => {
    if (size >= max - min) return (min + max) / 2;
    return Math.max(min + size / 2, Math.min(max - size / 2, c));
  };
  return {
    x: clampAxis(cx, viewWorldW, world.minX, world.maxX),
    y: clampAxis(cy, viewWorldH, world.minY, world.maxY),
  };
}

/** Pergerakan halus independen frame rate menuju target. */
export function smoothFollow(current: number, target: number, dtMs: number, rate = 10): number {
  const k = 1 - Math.exp((-rate * dtMs) / 1000);
  return current + (target - current) * k;
}

export interface ViewTransform {
  readonly viewW: number;
  readonly viewH: number;
  readonly camX: number;
  readonly camY: number;
  /** Piksel CSS per piksel dunia. */
  readonly scale: number;
}

/** Koordinat layar (piksel CSS) ke koordinat dunia. */
export function screenToWorld(sx: number, sy: number, v: ViewTransform): { x: number; y: number } {
  return { x: (sx - v.viewW / 2) / v.scale + v.camX, y: (sy - v.viewH / 2) / v.scale + v.camY };
}

/** Koordinat layar ke tile (indeks bulat, bisa di luar dunia). */
export function screenToTile(
  sx: number,
  sy: number,
  v: ViewTransform,
  tileSize: number,
): { tx: number; ty: number } {
  const w = screenToWorld(sx, sy, v);
  return { tx: Math.floor(w.x / tileSize), ty: Math.floor(w.y / tileSize) };
}
