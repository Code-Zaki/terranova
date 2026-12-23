import { Container, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import { CHARACTER_LAYERS, characterFrameName } from '../data/characterAnimations';
import { frameTexture } from './assets';
import { paletteColor } from './colors';

export const SCENE_WIDTH = 192;
export const SCENE_HEIGHT = 128;

/** Scene uji (?scene=test): tile autotile berulang dan satu karakter statis, untuk memeriksa ketajaman dan garis celah. */
export function createTestScene(terrain: Spritesheet, character: Spritesheet): Container {
  const scene = new Container();
  scene.addChild(new Graphics().rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT).fill(paletteColor('sky_1')));
  scene.addChild(new Graphics().rect(0, 0, SCENE_WIDTH, 16).fill(paletteColor('sky_0')));

  for (let col = 0; col < 6; col++) {
    const grass = new Sprite(frameTexture(terrain, 'tiles/grass/m1'));
    grass.position.set(col * 32, 64);
    const lowerName = col === 2 || col === 3 ? 'tiles/stone/m0v0' : 'tiles/dirt/m0v0';
    const lower = new Sprite(frameTexture(terrain, lowerName));
    lower.position.set(col * 32, 96);
    scene.addChild(grass, lower);
  }
  const body = new Container();
  for (const layer of CHARACTER_LAYERS) {
    body.addChild(new Sprite(frameTexture(character, characterFrameName('idle', 0, layer))));
  }
  body.position.set(80, 16);
  scene.addChild(body);
  return scene;
}
