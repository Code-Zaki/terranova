import { Container, Sprite, type Texture } from 'pixi.js';
import type { PlayerState } from '../core/game/types';
import type { PunchTiming } from '../core/interaction/punchTiming';
import { punchFrameIndex } from '../core/interaction/punchTiming';
import {
  CHARACTER_LAYERS,
  type CharacterAnimation,
  characterFrameName,
} from '../data/characterAnimations';
import { type GameAssets, frameTexture } from './assets';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Karakter berlapis: 8 sprite bertumpuk, frame dipilih dari status simulasi (bukan dari waktu render). */
export class CharacterView {
  readonly container = new Container();
  private readonly sprites: Sprite[] = [];
  private lastKey = '';

  constructor(
    private readonly assets: GameAssets,
    private readonly timing: PunchTiming,
    private readonly stepMs: number,
  ) {
    for (let i = 0; i < CHARACTER_LAYERS.length; i++) {
      const sprite = new Sprite();
      this.sprites.push(sprite);
      this.container.addChild(sprite);
    }
    this.container.pivot.set(16, 48);
  }

  animationFor(player: PlayerState): { animation: CharacterAnimation; frame: number } {
    if (player.punch) {
      return {
        animation: `punch_${player.punch.pose}` as CharacterAnimation,
        frame: punchFrameIndex(this.timing, player.punch.step),
      };
    }
    const specs = this.assets.animations.animations;
    switch (player.locomotion) {
      case 'jump':
        return { animation: 'jump', frame: player.vy < -150 ? 0 : 1 };
      case 'fall':
        return { animation: 'fall', frame: player.vy < 250 ? 0 : 1 };
      default: {
        const spec = specs[player.locomotion];
        const frame = Math.floor((player.animSteps * this.stepMs) / spec.frameMs) % spec.frames;
        return { animation: player.locomotion, frame };
      }
    }
  }

  update(player: PlayerState, alpha: number): void {
    const { animation, frame } = this.animationFor(player);
    const key = `${animation}/${frame}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      CHARACTER_LAYERS.forEach((layer, i) => {
        (this.sprites[i] as Sprite).texture = frameTexture(
          this.assets.character,
          characterFrameName(animation, frame, layer),
        ) as Texture;
      });
    }
    this.container.position.set(
      lerp(player.prevX, player.x, alpha),
      lerp(player.prevY, player.y, alpha),
    );
    this.container.scale.x = player.facing;
  }
}
