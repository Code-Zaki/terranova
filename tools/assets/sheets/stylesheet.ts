import { PixelCanvas } from '../lib/canvas';
import type { Palette } from '../lib/palette';
import { composeCharacter } from '../sprites/character';
import { buildTiles } from '../sprites/tiles';

export const SCENE_WIDTH = 192;
export const SCENE_HEIGHT = 128;
export const STYLESHEET_SCALE = 5;

function cloud(c: PixelCanvas, x: number, y: number): void {
  c.rect(x + 3, y, 12, 3, 'sky_2');
  c.rect(x, y + 3, 20, 4, 'sky_2');
  c.rect(x + 6, y - 3, 8, 3, 'sky_2');
}

/** Scene uji: 3 tile berulang dan 1 karakter statis. Tata letak sama dengan src/render/testScene.ts. */
export function buildStyleScene(palette: Palette): PixelCanvas {
  const tiles = buildTiles(palette);
  const scene = new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT, palette);
  scene.fill('sky_1');
  scene.rect(0, 0, SCENE_WIDTH, 16, 'sky_0');
  cloud(scene, 20, 24);
  cloud(scene, 140, 14);
  for (let col = 0; col < 6; col++) {
    scene.blit(tiles['tiles/grass'] as PixelCanvas, col * 32, 64);
    const lower = col === 2 || col === 3 ? 'tiles/stone' : 'tiles/dirt';
    scene.blit(tiles[lower] as PixelCanvas, col * 32, 96);
  }
  scene.blit(composeCharacter(palette), 80, 16);
  return scene;
}

export function buildStyleSheet(palette: Palette): PixelCanvas {
  return buildStyleScene(palette).scaled(STYLESHEET_SCALE);
}
