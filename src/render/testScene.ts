import { Container, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import { frameTexture } from './atlasLoader';
import { paletteColor } from './colors';

export const SCENE_WIDTH = 192;
export const SCENE_HEIGHT = 128;

const CHARACTER_LAYERS = ['body', 'shoes', 'pants', 'shirt', 'face', 'hair'] as const;

/** Scene uji Phase 0: 3 tile berulang dan 1 karakter statis (tata letak sama dengan style sheet). */
export function createTestScene(sheet: Spritesheet): Container {
  const scene = new Container();
  scene.addChild(new Graphics().rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT).fill(paletteColor('sky_1')));
  scene.addChild(new Graphics().rect(0, 0, SCENE_WIDTH, 16).fill(paletteColor('sky_0')));

  for (let col = 0; col < 6; col++) {
    const grass = new Sprite(frameTexture(sheet, 'tiles/grass'));
    grass.position.set(col * 32, 64);
    const lowerName = col === 2 || col === 3 ? 'tiles/stone' : 'tiles/dirt';
    const lower = new Sprite(frameTexture(sheet, lowerName));
    lower.position.set(col * 32, 96);
    scene.addChild(grass, lower);
  }

  const character = new Container();
  for (const layer of CHARACTER_LAYERS) {
    character.addChild(new Sprite(frameTexture(sheet, `character/${layer}`)));
  }
  character.position.set(80, 16);
  scene.addChild(character);
  return scene;
}
