import { Container, Sprite, type Spritesheet } from 'pixi.js';
import type { DecorInstance } from '../core/world/worldGen';
import { frameTexture } from './assets';

/** Pohon dekorasi (tahap Mature Tree). Footprint 1 tile; kanopi digambar tanpa kolisi. */
export function createTreesView(decor: readonly DecorInstance[], sheet: Spritesheet): Container {
  const container = new Container();
  for (const tree of decor) {
    const sprite = new Sprite(frameTexture(sheet, `trees/${tree.species}/stage3`));
    sprite.anchor.set(0.5, 1);
    sprite.position.set(tree.x, tree.y + 1);
    container.addChild(sprite);
  }
  return container;
}
