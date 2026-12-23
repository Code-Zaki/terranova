import { Container, Sprite, type Spritesheet } from 'pixi.js';
import type { DropEntity } from '../core/game/types';
import { frameTexture } from './assets';

/** Menyelaraskan sprite drop dengan state simulasi (dibuat saat muncul, dihapus saat diambil). */
export class DropsView {
  readonly container = new Container();
  private readonly sprites = new Map<number, Sprite>();

  constructor(private readonly misc: Spritesheet) {}

  update(drops: readonly DropEntity[], alpha: number, timeSec: number): void {
    const alive = new Set<number>();
    for (const drop of drops) {
      alive.add(drop.id);
      let sprite = this.sprites.get(drop.id);
      if (!sprite) {
        sprite = new Sprite(frameTexture(this.misc, `drops/${drop.itemId}`));
        sprite.anchor.set(0.5);
        this.sprites.set(drop.id, sprite);
        this.container.addChild(sprite);
      }
      const bob = drop.onGround ? Math.round(Math.sin(timeSec * 4 + drop.id) * 1.5) : 0;
      sprite.position.set(
        drop.prevX + (drop.x - drop.prevX) * alpha,
        drop.prevY + (drop.y - drop.prevY) * alpha - 2 + bob,
      );
    }
    for (const [id, sprite] of this.sprites) {
      if (!alive.has(id)) {
        sprite.destroy();
        this.sprites.delete(id);
      }
    }
  }
}
