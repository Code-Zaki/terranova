import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/config';
import {
  baseScale,
  clampCameraCenter,
  clampZoom,
  effectiveMinZoom,
  screenToTile,
  screenToWorld,
  smoothFollow,
} from '../../src/core/view/camera';

const view = DEFAULT_CONFIG.view;
const T = DEFAULT_CONFIG.tileSize;
const worldW = 100 * T;
const worldH = 60 * T;

describe('kamera dan zoom', () => {
  it('1x menampilkan refRows baris tile pada semua tinggi layar', () => {
    for (const h of [360, 720, 1080, 1440]) {
      expect(h / (baseScale(h, view, T) * T)).toBeCloseTo(view.refRows, 9);
    }
    expect(baseScale(360, view, T) * T).toBeCloseTo(18, 9);
    expect(baseScale(1080, view, T) * T).toBeCloseTo(54, 9);
  });

  it('zoom minimum efektif sesuai contoh dokumen teknis', () => {
    expect(effectiveMinZoom(800, 360, view, T, worldW, worldH)).toBeCloseTo(12 / 18, 5);
    expect(effectiveMinZoom(1920, 1080, view, T, worldW, worldH)).toBeCloseTo(0.5, 9);
    expect(effectiveMinZoom(3840, 1080, view, T, worldW, worldH)).toBeCloseTo(0.7111, 3);
  });

  it('tile tidak pernah lebih kecil dari ukuran minimum di layar', () => {
    for (const [w, h] of [
      [800, 360],
      [640, 320],
      [1280, 720],
      [1920, 1080],
    ] as const) {
      const zoom = effectiveMinZoom(w, h, view, T, worldW, worldH);
      const tilePx = baseScale(h, view, T) * zoom * T;
      expect(tilePx).toBeGreaterThanOrEqual(
        Math.min(view.minTilePx, view.zoomMax * baseScale(h, view, T) * T) - 1e-9,
      );
    }
  });

  it('zoom minimum efektif tidak pernah menampilkan area di luar dunia', () => {
    for (const [w, h] of [
      [800, 360],
      [1920, 1080],
      [3840, 1080],
      [1000, 1000],
    ] as const) {
      const zoom = effectiveMinZoom(w, h, view, T, worldW, worldH);
      const scale = baseScale(h, view, T) * zoom;
      expect(w / scale).toBeLessThanOrEqual(worldW + 1e-6);
      expect(h / scale).toBeLessThanOrEqual(worldH + 1e-6);
    }
  });

  it('nilai zoom dapat diubah lewat config', () => {
    const wide = { ...view, zoomMin: 0.25 };
    expect(effectiveMinZoom(1920, 1080, wide, T, worldW, worldH)).toBeCloseTo(0.356, 2);
  });

  it('clampZoom menjepit ke rentang', () => {
    expect(clampZoom(0.1, 0.5, 2)).toBe(0.5);
    expect(clampZoom(9, 0.5, 2)).toBe(2);
    expect(clampZoom(1.2, 0.5, 2)).toBe(1.2);
  });

  it('pusat kamera dijepit ke dalam dunia dan dipusatkan bila tampilan lebih besar', () => {
    const world = { minX: 0, minY: 0, maxX: worldW, maxY: worldH };
    expect(clampCameraCenter(0, 0, 800, 400, world)).toEqual({ x: 400, y: 200 });
    expect(clampCameraCenter(99999, 99999, 800, 400, world)).toEqual({
      x: worldW - 400,
      y: worldH - 200,
    });
    expect(clampCameraCenter(500, 500, 99999, 99999, world)).toEqual({
      x: worldW / 2,
      y: worldH / 2,
    });
  });

  it('smoothFollow konvergen dan independen frame rate', () => {
    let a = 0;
    for (let i = 0; i < 60; i++) a = smoothFollow(a, 100, 1000 / 60);
    let b = 0;
    for (let i = 0; i < 30; i++) b = smoothFollow(b, 100, 1000 / 30);
    expect(a).toBeGreaterThan(99);
    expect(a).toBeCloseTo(b, 6);
  });

  it('layar -> dunia -> tile bolak-balik, termasuk koordinat negatif', () => {
    const v = { viewW: 800, viewH: 400, camX: 1000, camY: 500, scale: 2 };
    expect(screenToWorld(400, 200, v)).toEqual({ x: 1000, y: 500 });
    expect(screenToTile(400, 200, v, T)).toEqual({ tx: 31, ty: 15 });
    expect(screenToTile(0, 0, { ...v, camX: 0, camY: 0 }, T)).toEqual({ tx: -7, ty: -4 });
  });
});
