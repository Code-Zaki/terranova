import {
  CHARACTER_ANIMATIONS,
  CHARACTER_LAYERS,
  type CharacterAnimation,
  type CharacterLayer,
  characterFrameName,
} from '../../../src/data/characterAnimations';
import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';

export const CHARACTER_WIDTH = 32;
export const CHARACTER_HEIGHT = 48;

interface Leg {
  dx: number;
  lift: number;
}
interface Arm {
  dx: number;
  dy: number;
}
type Reach = { dir: 'h' | 'up' | 'down'; len: number };

export interface Pose {
  bob: number;
  lean: number;
  legBack: Leg;
  legFront: Leg;
  armBack: Arm;
  armFront: Arm;
  reach?: Reach;
  openMouth?: boolean;
}

const stand = (over: Partial<Pose> = {}): Pose => ({
  bob: 0,
  lean: 0,
  legBack: { dx: 0, lift: 0 },
  legFront: { dx: 0, lift: 0 },
  armBack: { dx: 0, dy: 0 },
  armFront: { dx: 0, dy: 0 },
  ...over,
});

function walkFrames(): Pose[] {
  return [
    stand({
      bob: 1,
      legFront: { dx: 3, lift: 0 },
      legBack: { dx: -3, lift: 1 },
      armFront: { dx: -2, dy: 0 },
      armBack: { dx: 2, dy: 0 },
    }),
    stand({ bob: 0, legFront: { dx: 0, lift: 0 }, legBack: { dx: 0, lift: 3 } }),
    stand({
      bob: 1,
      legFront: { dx: -3, lift: 1 },
      legBack: { dx: 3, lift: 0 },
      armFront: { dx: 2, dy: 0 },
      armBack: { dx: -2, dy: 0 },
    }),
    stand({ bob: 0, legFront: { dx: 0, lift: 3 }, legBack: { dx: 0, lift: 0 } }),
  ];
}

function runFrames(): Pose[] {
  const half = [
    {
      b: { dx: -5, lift: 4 },
      f: { dx: 4, lift: 0 },
      bob: 0,
      af: { dx: -3, dy: -1 },
      ab: { dx: 3, dy: -1 },
    },
    {
      b: { dx: -2, lift: 6 },
      f: { dx: 1, lift: 0 },
      bob: 1,
      af: { dx: -1, dy: 0 },
      ab: { dx: 1, dy: 0 },
    },
    {
      b: { dx: 2, lift: 3 },
      f: { dx: -3, lift: 1 },
      bob: 0,
      af: { dx: 2, dy: -1 },
      ab: { dx: -2, dy: -1 },
    },
  ];
  const first = half.map((h) =>
    stand({ bob: h.bob, lean: 1, legBack: h.b, legFront: h.f, armFront: h.af, armBack: h.ab }),
  );
  const second = half.map((h) =>
    stand({
      bob: h.bob,
      lean: 1,
      legBack: h.f,
      legFront: h.b,
      armFront: { dx: -h.af.dx, dy: h.af.dy },
      armBack: { dx: -h.ab.dx, dy: h.ab.dy },
    }),
  );
  return [...first, ...second];
}

function punchFrames(dir: 'h' | 'up' | 'down'): Pose[] {
  const planted = { legBack: { dx: -3, lift: 0 }, legFront: { dx: 3, lift: 0 } };
  const len = dir === 'h' ? [0, 6, 9, 5] : dir === 'up' ? [0, 7, 10, 6] : [0, 6, 9, 5];
  return [
    stand({ ...planted, lean: -1, armFront: { dx: -3, dy: -1 }, armBack: { dx: 2, dy: 0 } }),
    stand({ ...planted, reach: { dir, len: len[1] as number } }),
    stand({ ...planted, reach: { dir, len: len[2] as number }, openMouth: true }),
    stand({ ...planted, reach: { dir, len: len[3] as number } }),
  ];
}

export const POSES: Record<CharacterAnimation, Pose[]> = {
  idle: [stand(), stand({ bob: 1 })],
  walk: walkFrames(),
  run: runFrames(),
  jump: [
    stand({
      legBack: { dx: -2, lift: 3 },
      legFront: { dx: 2, lift: 4 },
      armFront: { dx: 1, dy: -6 },
      armBack: { dx: -1, dy: -6 },
    }),
    stand({
      legBack: { dx: -2, lift: 4 },
      legFront: { dx: 2, lift: 5 },
      armFront: { dx: 1, dy: -7 },
      armBack: { dx: -1, dy: -7 },
    }),
  ],
  fall: [
    stand({
      legBack: { dx: -3, lift: 0 },
      legFront: { dx: 3, lift: 1 },
      armFront: { dx: 2, dy: -3 },
      armBack: { dx: -2, dy: -3 },
    }),
    stand({
      legBack: { dx: -4, lift: 0 },
      legFront: { dx: 4, lift: 0 },
      armFront: { dx: 2, dy: -5 },
      armBack: { dx: -2, dy: -5 },
    }),
  ],
  punch_h: punchFrames('h'),
  punch_up: punchFrames('up'),
  punch_down: punchFrames('down'),
};

const OUT = 'outline';

function cut(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  for (const [px, py] of [
    [x, y],
    [x + w - 1, y],
    [x, y + h - 1],
    [x + w - 1, y + h - 1],
  ] as const) {
    c.set(px, py, null);
  }
}

function head(c: PixelCanvas, L: number, B: number, key: string): void {
  c.rect(8 + L, 4 + B, 16, 16, key);
  cut(c, 8 + L, 4 + B, 16, 16);
}

function armRects(
  c: PixelCanvas,
  x: number,
  y: number,
  key: string,
  sleeve: string | null,
  sleeveRows = 5,
): void {
  c.rect(x, y, 3, 10, key);
  if (sleeve) c.rect(x, y, 3, sleeveRows, sleeve);
}

function glove(c: PixelCanvas, x: number, y: number): void {
  c.rect(x, y, 5, 5, 'ember_2');
  c.rect(x, y + 4, 5, 1, 'ember_1');
  c.rect(x + 4, y, 1, 5, 'ember_1');
  c.rect(x, y, 2, 1, 'ember_3');
  c.set(x, y + 1, 'ember_3');
}

export function drawPose(p: Palette, pose: Pose): Record<CharacterLayer, PixelCanvas> {
  const mk = (): PixelCanvas => new PixelCanvas(CHARACTER_WIDTH, CHARACTER_HEIGHT, p);
  const L = pose.lean;
  const B = pose.bob;
  const legBX = 11 + pose.legBack.dx;
  const legFX = 17 + pose.legFront.dx;
  const legBH = 12 - pose.legBack.lift;
  const legFH = 12 - pose.legFront.lift;

  const body = mk();
  armRects(body, 7 + L + pose.armBack.dx, 21 + B + pose.armBack.dy, 'skin_1', null);
  body.rect(10 + L, 20 + B, 12, 12, 'skin_2');
  body.rect(legBX, 32, 4, legBH, 'skin_2');
  body.rect(legFX, 32, 4, legFH, 'skin_2');
  head(body, L, B, 'skin_2');
  body.rect(9 + L, 5 + B, 3, 1, 'skin_3');
  body.rect(9 + L, 6 + B, 1, 2, 'skin_3');
  body.rect(22 + L, 6 + B, 1, 12, 'skin_1');
  body.rect(10 + L, 18 + B, 12, 1, 'skin_1');
  body.outline(OUT);

  const shoes = mk();
  for (const [x, lift] of [
    [legBX, pose.legBack.lift],
    [legFX, pose.legFront.lift],
  ] as const) {
    shoes.rect(x - 1, 44 - lift, 6, 4, 'shoe_1');
    shoes.rect(x - 1, 47 - lift, 6, 1, 'shoe_0');
    shoes.rect(x + 3, 44 - lift, 2, 1, 'shoe_0');
  }
  shoes.outline(OUT);

  const pants = mk();
  pants.rect(10 + L, 30 + B, 12, 2, 'pants_1');
  pants.rect(10 + L, 30 + B, 12, 1, 'pants_0');
  for (const [x, h] of [
    [legBX, legBH],
    [legFX, legFH],
  ] as const) {
    pants.rect(x, 32, 4, h, 'pants_1');
    pants.rect(x, 32, 1, h, 'pants_2');
    pants.rect(x + 3, 32, 1, h, 'pants_0');
  }
  pants.outline(OUT);

  const shirt = mk();
  shirt.rect(10 + L, 20 + B, 12, 10, 'shirt_1');
  shirt.rect(21 + L, 20 + B, 1, 10, 'shirt_0');
  shirt.rect(10 + L, 29 + B, 12, 1, 'shirt_0');
  shirt.rect(14 + L, 20 + B, 4, 1, 'shirt_0');
  shirt.rect(11 + L, 21 + B, 3, 1, 'shirt_2');
  shirt.rect(11 + L, 22 + B, 1, 3, 'shirt_2');
  shirt.rect(7 + L + pose.armBack.dx, 21 + B + pose.armBack.dy, 3, 5, 'shirt_0');
  shirt.outline(OUT);

  const armSkin = mk();
  const armSleeve = mk();
  if (!pose.reach) {
    const ax = 22 + L + pose.armFront.dx;
    const ay = 21 + B + pose.armFront.dy;
    armRects(armSkin, ax, ay, 'skin_2', null);
    armSkin.rect(ax + 2, ay, 1, 10, 'skin_1');
    armSleeve.rect(ax, ay, 3, 5, 'shirt_1');
    armSleeve.rect(ax, ay + 4, 3, 1, 'shirt_0');
    armSleeve.set(ax, ay, 'shirt_2');
  } else {
    const { dir, len } = pose.reach;
    if (dir === 'h') {
      armSkin.rect(22 + L, 22 + B, len - 3, 3, 'skin_2');
      glove(armSkin, 22 + L + len - 4, 21 + B);
      armSleeve.rect(22 + L, 22 + B, 4, 3, 'shirt_1');
      armSleeve.rect(25 + L, 22 + B, 1, 3, 'shirt_0');
    } else if (dir === 'up') {
      const tipY = 22 + B - len;
      armSkin.rect(23 + L, tipY + 5, 3, len - 3, 'skin_2');
      glove(armSkin, 22 + L, tipY);
      armSleeve.rect(23 + L, 20 + B, 3, 4, 'shirt_1');
      armSleeve.rect(23 + L, 23 + B, 3, 1, 'shirt_0');
    } else {
      const steps = len - 4;
      for (let i = 0; i < steps; i++) armSkin.rect(22 + L + i, 23 + B + i, 3, 3, 'skin_2');
      glove(armSkin, 22 + L + steps, 22 + B + steps);
      armSleeve.rect(22 + L, 23 + B, 3, 3, 'shirt_1');
      armSleeve.rect(23 + L, 24 + B, 3, 3, 'shirt_1');
      armSleeve.rect(23 + L, 26 + B, 3, 1, 'shirt_0');
    }
  }
  armSkin.outline(OUT);
  armSleeve.outline(OUT);

  const face = mk();
  for (const x of [11, 18]) {
    face.rect(x + L, 12 + B, 3, 4, 'white');
    face.rect(x + 1 + L, 13 + B, 2, 3, OUT);
    face.rect(x + L, 11 + B, 3, 1, 'hair_0');
  }
  if (pose.openMouth) face.rect(15 + L, 17 + B, 3, 2, OUT);
  else face.rect(14 + L, 17 + B, 4, 1, 'skin_0');

  const hair = mk();
  hair.rect(8 + L, 4 + B, 16, 6, 'hair_1');
  hair.set(8 + L, 4 + B, null);
  hair.set(23 + L, 4 + B, null);
  hair.rect(8 + L, 10 + B, 2, 4, 'hair_1');
  hair.rect(22 + L, 10 + B, 2, 4, 'hair_1');
  hair.rect(10 + L, 9 + B, 12, 1, 'hair_0');
  hair.rect(10 + L, 5 + B, 5, 1, 'hair_2');
  hair.rect(9 + L, 6 + B, 1, 3, 'hair_2');
  hair.rect(22 + L, 5 + B, 1, 4, 'hair_0');
  hair.rect(15 + L, 2 + B, 2, 2, 'grass_1');
  hair.rect(12 + L, 1 + B, 3, 2, 'grass_2');
  hair.rect(17 + L, 1 + B, 3, 2, 'grass_2');
  hair.set(12 + L, 1 + B, 'grass_3');
  hair.set(17 + L, 1 + B, 'grass_3');
  hair.outline(OUT);

  return {
    body,
    shoes,
    pants,
    shirt,
    face,
    hair,
    arm_skin: armSkin,
    arm_sleeve: armSleeve,
  };
}

/** Seluruh frame karakter untuk atlas: char/<anim>/<frame>/<layer>. */
export function buildCharacterFrames(p: Palette): Record<string, PixelCanvas> {
  const frames: Record<string, PixelCanvas> = {};
  for (const anim of Object.keys(CHARACTER_ANIMATIONS) as CharacterAnimation[]) {
    const poses = POSES[anim];
    if (poses.length !== CHARACTER_ANIMATIONS[anim].frames) {
      throw new Error(`Jumlah pose ${anim} tidak sesuai spesifikasi.`);
    }
    poses.forEach((pose, index) => {
      const layers = drawPose(p, pose);
      for (const layer of CHARACTER_LAYERS) {
        frames[characterFrameName(anim, index, layer)] = layers[layer];
      }
    });
  }
  return frames;
}

export function composeFrame(
  p: Palette,
  frames: Record<string, PixelCanvas>,
  anim: CharacterAnimation,
  index: number,
): PixelCanvas {
  const out = new PixelCanvas(CHARACTER_WIDTH, CHARACTER_HEIGHT, p);
  for (const layer of CHARACTER_LAYERS) {
    out.blit(frames[characterFrameName(anim, index, layer)] as PixelCanvas, 0, 0);
  }
  return out;
}
