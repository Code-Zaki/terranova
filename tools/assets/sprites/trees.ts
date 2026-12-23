import { SeededRng } from '../../../src/core/sim/rng';
import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const TREE_STAGES = 5;
const OUT = 'outline';

type Ramp = readonly [string, string, string, string];

interface Species {
  readonly name: string;
  readonly leaf: Ramp;
  readonly fruit: string;
  readonly shape: 'round' | 'cone' | 'umbrella';
}

const ramp = (n: string): Ramp => [`${n}_0`, `${n}_1`, `${n}_2`, `${n}_3`];

export const TREE_DEFS: readonly Species[] = [
  { name: 'bulat_hijau', leaf: ramp('grass'), fruit: 'gem_1', shape: 'round' },
  { name: 'cemara', leaf: ramp('teal'), fruit: 'wood_2', shape: 'cone' },
  { name: 'akasia_emas', leaf: ramp('amber'), fruit: 'ember_2', shape: 'umbrella' },
];

type Mask = Set<number>;
const key = (x: number, y: number): number => y * 256 + x;

function ellipseMask(mask: Mask, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1 && x >= 0 && y >= 0 && x < 128 && y < 128) mask.add(key(x, y));
    }
  }
}

function triangleMask(mask: Mask, cx: number, top: number, bottom: number, halfBase: number): void {
  for (let y = top; y <= bottom; y++) {
    const half = Math.round(((y - top + 1) / (bottom - top + 1)) * halfBase);
    for (let x = cx - half; x <= cx + half - 1; x++) {
      if (x >= 0 && y >= 0 && x < 128 && y < 128) mask.add(key(x, y));
    }
  }
}

/** Mewarnai massa kanopi: terang di kiri atas, gelap di kanan bawah, dengan gumpalan daun 2x2. */
function paintMass(
  c: PixelCanvas,
  mask: Mask,
  leaf: Ramp,
  rng: SeededRng,
  centre: { x: number; y: number; r: number },
): void {
  for (const k of mask) {
    const x = k % 256;
    const y = Math.floor(k / 256);
    if (x >= c.width || y >= c.height) continue;
    const t = (-(x - centre.x) - (y - centre.y) * 1.2) / centre.r;
    const tone = t > 0.45 ? 3 : t > 0.0 ? 2 : t > -0.5 ? 1 : 0;
    c.set(x, y, leaf[Math.max(0, Math.min(3, tone))] as string);
  }
  const cells = [...mask];
  for (let i = 0; i < Math.round(mask.size / 28); i++) {
    const k = rng.pick(cells);
    const x = k % 256;
    const y = Math.floor(k / 256);
    if (mask.has(key(x + 1, y)) && mask.has(key(x, y + 1)) && mask.has(key(x + 1, y + 1))) {
      const base = c.get(x, y);
      const idx = leaf.findIndex((l) => l === base);
      const next = leaf[Math.min(3, idx + 1)] as string;
      c.rect(x, y, 2, 2, next);
      c.set(x + 1, y + 1, base);
    }
  }
}

function trunk(c: PixelCanvas, x: number, top: number, bottom: number, w: number): void {
  c.rect(x, top, w, bottom - top + 1, 'wood_2');
  c.rect(x, top, 1, bottom - top + 1, 'wood_3');
  c.rect(x + w - 1, top, 1, bottom - top + 1, 'wood_1');
  c.rect(x - 1, bottom - 1, w + 2, 2, 'wood_1');
  c.rect(x - 1, bottom - 1, 1, 2, 'wood_2');
}

function canopyMask(
  sp: Species,
  size: 'full' | 'small',
  w: number,
  groundY: number,
): { mask: Mask; centre: { x: number; y: number; r: number } } {
  const mask: Mask = new Set();
  const cx = w / 2;
  const k = size === 'full' ? 1 : 0.45;
  if (sp.shape === 'round') {
    const cy = groundY - 36 * k - (size === 'full' ? 4 : 2);
    ellipseMask(mask, cx, cy, 22 * k, 17 * k);
    ellipseMask(mask, cx - 14 * k, cy + 6 * k, 12 * k, 10 * k);
    ellipseMask(mask, cx + 14 * k, cy + 6 * k, 12 * k, 10 * k);
    return { mask, centre: { x: cx, y: cy, r: 22 * k } };
  }
  if (sp.shape === 'cone') {
    const base = groundY - 14 * k;
    const tiers = size === 'full' ? 4 : 3;
    for (let i = 0; i < tiers; i++) {
      const bottom = Math.round(base - i * 11 * k);
      const top = Math.round(bottom - 17 * k);
      triangleMask(mask, Math.round(cx), top, bottom, Math.round((24 - i * 5) * k));
    }
    return { mask, centre: { x: cx, y: base - 20 * k, r: 26 * k } };
  }
  const cy = groundY - 34 * k;
  ellipseMask(mask, cx, cy, 29 * k, 11 * k);
  ellipseMask(mask, cx - 12 * k, cy - 6 * k, 14 * k, 8 * k);
  ellipseMask(mask, cx + 14 * k, cy - 5 * k, 13 * k, 8 * k);
  return { mask, centre: { x: cx, y: cy, r: 28 * k } };
}

function drawCanopy(
  p: Palette,
  sp: Species,
  w: number,
  h: number,
  size: 'full' | 'small',
  fruit: boolean,
): PixelCanvas {
  const c = new PixelCanvas(w, h, p);
  const rng = SeededRng.fromSeed(`tree:${sp.name}:${size}`);
  const groundY = h - 1;
  const cx = Math.floor(w / 2);
  const tw = size === 'full' ? 6 : 4;
  const trunkTop =
    sp.shape === 'cone' ? groundY - 20 : sp.shape === 'umbrella' ? groundY - 32 : groundY - 26;
  const { mask, centre } = canopyMask(sp, size, w, groundY);
  if (size === 'small') {
    trunk(c, cx - tw / 2, groundY - 16, groundY, tw);
  } else if (sp.shape === 'umbrella') {
    trunk(c, cx - 3, groundY - 14, groundY, tw);
    c.rect(cx - 2, trunkTop, 4, 16, 'wood_2');
    c.rect(cx - 2, trunkTop, 1, 16, 'wood_3');
    c.rect(cx + 1, trunkTop, 1, 16, 'wood_1');
  } else {
    trunk(c, cx - tw / 2, trunkTop, groundY, tw);
  }
  paintMass(c, mask, sp.leaf, rng, centre);
  if (fruit) {
    const cells = [...mask];
    for (let i = 0; i < 7; i++) {
      const k = rng.pick(cells);
      const x = k % 256;
      const y = Math.floor(k / 256);
      if (mask.has(key(x + 1, y + 1))) {
        c.rect(x, y, 2, 2, sp.fruit);
        c.set(x, y, 'white');
      }
    }
  }
  c.outline(OUT);
  return c;
}

function seedStage(p: Palette, sp: Species): PixelCanvas {
  const c = new PixelCanvas(32, 32, p);
  c.ellipse(16, 28, 11, 5, 'dirt_2');
  c.ellipse(14, 27, 6, 3, 'dirt_3');
  c.rect(10, 29, 12, 2, 'dirt_1');
  c.rect(14, 22, 4, 5, sp.leaf[2]);
  c.rect(14, 22, 1, 5, sp.leaf[3]);
  c.rect(17, 22, 1, 5, sp.leaf[1]);
  c.outline(OUT);
  return c;
}

function sproutStage(p: Palette, sp: Species): PixelCanvas {
  const c = new PixelCanvas(32, 32, p);
  c.ellipse(16, 28, 11, 5, 'dirt_2');
  c.rect(10, 29, 12, 2, 'dirt_1');
  c.rect(15, 16, 2, 12, 'grass_1');
  c.rect(8, 12, 7, 4, sp.leaf[2]);
  c.rect(17, 10, 7, 4, sp.leaf[2]);
  c.rect(8, 12, 7, 1, sp.leaf[3]);
  c.rect(17, 10, 7, 1, sp.leaf[3]);
  c.rect(8, 15, 7, 1, sp.leaf[1]);
  c.rect(17, 13, 7, 1, sp.leaf[1]);
  c.outline(OUT);
  return c;
}

/** Lima tahap pohon (GDD 8.3): trees/<spesies>/stage0..4. */
export function buildTreeFrames(p: Palette): Record<string, PixelCanvas> {
  const frames: Record<string, PixelCanvas> = {};
  for (const sp of TREE_DEFS) {
    frames[`trees/${sp.name}/stage0`] = seedStage(p, sp);
    frames[`trees/${sp.name}/stage1`] = sproutStage(p, sp);
    frames[`trees/${sp.name}/stage2`] = drawCanopy(p, sp, 32, 48, 'small', false);
    frames[`trees/${sp.name}/stage3`] = drawCanopy(p, sp, 64, 64, 'full', false);
    frames[`trees/${sp.name}/stage4`] = drawCanopy(p, sp, 64, 64, 'full', true);
  }
  return frames;
}
