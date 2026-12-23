import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const HILLS_WIDTH = 256;

interface HillSpec {
  readonly height: number;
  readonly top: number;
  readonly amp: [number, number, number];
  readonly harmonics: [number, number, number];
  readonly phase: number;
  readonly light: string;
  readonly base: string;
  readonly shade: string;
}

function hills(p: Palette, spec: HillSpec): PixelCanvas {
  const c = new PixelCanvas(HILLS_WIDTH, spec.height, p);
  for (let x = 0; x < HILLS_WIDTH; x++) {
    const t = (2 * Math.PI * x) / HILLS_WIDTH;
    const surface = Math.round(
      spec.top +
        spec.amp[0] * Math.sin(t * spec.harmonics[0] + spec.phase) +
        spec.amp[1] * Math.sin(t * spec.harmonics[1] + spec.phase * 2.3) +
        spec.amp[2] * Math.sin(t * spec.harmonics[2] + spec.phase * 0.7),
    );
    for (let y = surface; y < spec.height; y++) {
      const depth = y - surface;
      c.set(
        x,
        y,
        depth < 2 ? spec.light : depth > 16 + ((x >> 3) % 3) * 3 ? spec.shade : spec.base,
      );
    }
  }
  return c;
}

/** Dua lapis perbukitan yang dapat diulang horizontal (periodik). */
export function buildHills(p: Palette): { far: PixelCanvas; near: PixelCanvas } {
  return {
    far: hills(p, {
      height: 72,
      top: 26,
      amp: [14, 8, 4],
      harmonics: [2, 5, 9],
      phase: 0.5,
      light: 'hill_2',
      base: 'hill_2',
      shade: 'hill_1',
    }),
    near: hills(p, {
      height: 56,
      top: 22,
      amp: [10, 6, 3],
      harmonics: [3, 7, 11],
      phase: 1.9,
      light: 'hill_2',
      base: 'hill_1',
      shade: 'hill_0',
    }),
  };
}

export function buildSun(p: Palette): PixelCanvas {
  const c = new PixelCanvas(48, 48, p);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x0 = Math.round(24 + Math.cos(a) * 16);
    const y0 = Math.round(24 + Math.sin(a) * 16);
    const x1 = Math.round(24 + Math.cos(a) * 22);
    const y1 = Math.round(24 + Math.sin(a) * 22);
    c.stroke(x0, y0, x1, y1, 'sun_1');
  }
  c.ellipse(24, 24, 14, 14, 'sun_0');
  c.ellipse(24, 24, 12, 12, 'sun_1');
  c.ellipse(21, 21, 7, 7, 'sun_2');
  c.ellipse(20, 20, 3, 3, 'white');
  return c;
}

function cloud(p: Palette, w: number, h: number, puffs: [number, number, number][]): PixelCanvas {
  const c = new PixelCanvas(w, h, p);
  for (const [cx, cy, r] of puffs) c.ellipse(cx, cy + 2, r, r, 'cloud_0');
  for (const [cx, cy, r] of puffs) c.ellipse(cx, cy, r, r, 'cloud_1');
  for (const [cx, cy, r] of puffs)
    c.ellipse(cx - 1, cy - 2, Math.max(2, r - 3), Math.max(2, r - 3), 'cloud_2');
  c.rect(0, h - 5, w, 5, null);
  return c;
}

export function buildClouds(p: Palette): PixelCanvas[] {
  return [
    cloud(p, 60, 26, [
      [14, 16, 9],
      [28, 11, 12],
      [43, 16, 10],
    ]),
    cloud(p, 44, 20, [
      [11, 13, 8],
      [24, 9, 9],
      [34, 13, 7],
    ]),
    cloud(p, 76, 30, [
      [14, 19, 10],
      [30, 13, 13],
      [48, 14, 12],
      [63, 20, 9],
    ]),
  ];
}
