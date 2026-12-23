import { DEFAULT_CONFIG } from '../../../src/config/defaults';
import { EdgeBit, edgeMask, variantIndex } from '../../../src/core/world/autotile';
import { BlockTable } from '../../../src/core/world/blockTable';
import { Layer } from '../../../src/core/world/tileGrid';
import { generateWorld } from '../../../src/core/world/worldGen';
import {
  CHARACTER_ANIMATIONS,
  type CharacterAnimation,
} from '../../../src/data/characterAnimations';
import { terrainFrameName } from '../../../src/data/atlasNames';
import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';
import { composeFrame } from '../sprites/character';

const IDS = { dirt: 1, grass: 2, stone: 3 };
const SPRITES: Record<number, string> = { 1: 'tiles/dirt', 2: 'tiles/grass', 3: 'tiles/stone' };

export interface PreviewInputs {
  readonly palette: Palette;
  readonly terrain: Record<string, PixelCanvas>;
  readonly character: Record<string, PixelCanvas>;
  readonly trees: Record<string, PixelCanvas>;
  readonly hills: { far: PixelCanvas; near: PixelCanvas };
  readonly sun: PixelCanvas;
  readonly clouds: PixelCanvas[];
  readonly sparks: Record<string, PixelCanvas>;
  readonly drop: PixelCanvas;
}

/** Lembar animasi karakter: satu baris per animasi, diperbesar 3x. */
export function buildCharacterSheet(inputs: PreviewInputs): PixelCanvas {
  const { palette, character } = inputs;
  const anims = Object.keys(CHARACTER_ANIMATIONS) as CharacterAnimation[];
  const maxFrames = Math.max(...anims.map((a) => CHARACTER_ANIMATIONS[a].frames));
  const sheet = new PixelCanvas(maxFrames * 36 + 4, anims.length * 52 + 4, palette);
  sheet.fill('sky_1');
  anims.forEach((anim, row) => {
    for (let f = 0; f < CHARACTER_ANIMATIONS[anim].frames; f++) {
      sheet.blit(composeFrame(palette, character, anim, f), 4 + f * 36, 4 + row * 52);
    }
  });
  return sheet.scaled(3);
}

function rectOutline(
  c: PixelCanvas,
  x: number,
  y: number,
  w: number,
  h: number,
  key: string,
  thick = 2,
): void {
  const clip = (px: number, py: number, pw: number, ph: number): void => {
    for (let yy = py; yy < py + ph; yy++) {
      for (let xx = px; xx < px + pw; xx++) {
        if (xx >= 0 && yy >= 0 && xx < c.width && yy < c.height) c.set(xx, yy, key);
      }
    }
  };
  clip(x, y, w, thick);
  clip(x, y + h - thick, w, thick);
  clip(x, y, thick, h);
  clip(x + w - thick, y, thick, h);
}

/** Pratinjau adegan dari data nyata (world gen, autotile, pohon, karakter, Punch, drop). */
export function buildScenePreview(inputs: PreviewInputs, debugGrid: boolean): PixelCanvas {
  const { palette, terrain, character, trees, hills, sun, clouds, sparks, drop } = inputs;
  const cfg = DEFAULT_CONFIG;
  const world = generateWorld(cfg, IDS);
  const table = new BlockTable(
    new Map(
      [1, 2, 3].map((id) => [
        id,
        { itemId: `b${id}`, solidity: 'solid' as const, hitsToBreak: 3, dropItemId: `b${id}` },
      ]),
    ),
  );
  const W = 384;
  const H = 216;
  const tile = cfg.tileSize;
  const scene = new PixelCanvas(W, H, palette);
  const camX = Math.round(world.spawn.x - W / 2);
  const camY = Math.round(world.spawn.y - 128);

  // langit: pita warna tegas
  scene.rect(0, 0, W, H, 'sky_1');
  scene.rect(0, 0, W, 60, 'sky_0');
  scene.rect(0, 120, W, H - 120, 'sky_2');
  scene.blit(sun.scaled(2), 250, 8, true);
  const cloudSpots: [number, number, number][] = [
    [20, 30, 0],
    [150, 50, 1],
    [300, 70, 2],
  ];
  for (const [cx, cy, i] of cloudSpots)
    scene.blit((clouds[i] as PixelCanvas).scaled(2), cx, cy, true);
  const horizon = world.spawn.y - camY;
  const tileHills = (hill: PixelCanvas, top: number, shift: number): void => {
    const big = hill.scaled(2);
    for (let x = -shift; x < W; x += big.width) {
      for (let yy = 0; yy < big.height; yy++) {
        for (let xx = 0; xx < big.width; xx++) {
          const key = big.get(xx, yy);
          const px = x + xx;
          const py = top + yy;
          if (key !== null && px >= 0 && px < W && py >= 0 && py < H) scene.set(px, py, key);
        }
      }
    }
  };
  tileHills(hills.far, horizon - 96, 40);
  tileHills(hills.near, horizon - 64, 150);

  // terrain
  for (let ty = Math.floor(camY / tile) - 1; ty <= Math.ceil((camY + H) / tile); ty++) {
    for (let tx = Math.floor(camX / tile) - 1; tx <= Math.ceil((camX + W) / tile); tx++) {
      const id = world.grid.getTile(Layer.Foreground, tx, ty);
      if (id <= 0) continue;
      const mask = edgeMask(world.grid, table, tx, ty);
      const frame = terrain[
        terrainFrameName(SPRITES[id] as string, mask, variantIndex(tx, ty, 3))
      ] as PixelCanvas;
      scene.blit(frame, tx * tile - camX, ty * tile - camY, true);
    }
  }
  // pohon
  for (const d of world.decor) {
    const frame = trees[`trees/${d.species}/stage3`];
    if (!frame) continue;
    const x = Math.round(d.x - frame.width / 2) - camX;
    const y = Math.round(d.y - frame.height) - camY;
    if (x > -64 && x < W) scene.blit(frame, x, y + 1, true);
  }
  // pemain (Punch, frame benturan) menghadap target
  const px = Math.round(world.spawn.x) - 16 - camX;
  const py = Math.round(world.spawn.y) - 48 - camY;
  scene.blit(composeFrame(palette, character, 'punch_h', 2), px, py, true);
  // target: 2 tile ke kanan, 1 tile ke bawah dari jangkar (permukaan)
  const spawnCol = Math.floor(world.spawn.x / tile);
  const spawnRow = Math.round(world.spawn.y / tile);
  const targetX = (spawnCol + 2) * tile - camX;
  const targetY = (spawnRow + 0) * tile - camY;
  scene.blit(terrain['tiles/crack/1'] as PixelCanvas, targetX, targetY, true);
  rectOutline(scene, targetX, targetY, tile, tile, 'grass_3');
  scene.blit(sparks['fx/spark_1'] as PixelCanvas, targetX + 8, targetY + 8, true);
  scene.blit(drop, (spawnCol - 2) * tile + 8 - camX, spawnRow * tile - 16 - camY, true);

  if (debugGrid) {
    const ax = spawnCol - camX / tile;
    const ay = spawnRow - 1 - camY / tile;
    const rx = Math.round((ax - cfg.interaction.rangeX) * tile);
    const ry = Math.round((ay - cfg.interaction.rangeY) * tile);
    const rw = (cfg.interaction.rangeX * 2 + 1) * tile;
    const rh = (cfg.interaction.rangeY * 2 + 1) * tile;
    for (let gx = 0; gx <= cfg.interaction.rangeX * 2 + 1; gx++) {
      for (let y = ry; y < ry + rh; y += 2) {
        const x = rx + gx * tile;
        if (x >= 0 && x < W && y >= 0 && y < H) scene.set(x, y, 'white');
      }
    }
    for (let gy = 0; gy <= cfg.interaction.rangeY * 2 + 1; gy++) {
      for (let x = rx; x < rx + rw; x += 2) {
        const y = ry + gy * tile;
        if (x >= 0 && x < W && y >= 0 && y < H) scene.set(x, y, 'white');
      }
    }
    rectOutline(scene, rx, ry, rw, rh, 'sun_1', 1);
  }
  void EdgeBit;
  return scene.scaled(3);
}
