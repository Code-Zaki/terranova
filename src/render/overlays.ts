import { Container, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import type { TileRef } from '../core/interaction/range';
import { frameTexture } from './assets';
import { paletteColor } from './colors';

/** Indikator target (valid/tidak valid), grid jangkauan debug, dan efek benturan. */
export class OverlayRenderer {
  readonly container = new Container();
  private readonly indicator = new Graphics();
  private readonly grid = new Graphics();
  private readonly streak = new Graphics();
  private readonly sparks: { sprite: Sprite; age: number }[] = [];

  constructor(
    private readonly misc: Spritesheet,
    private readonly tileSize: number,
  ) {
    this.container.addChild(this.grid, this.streak, this.indicator);
  }

  drawIndicator(target: TileRef | null, valid: boolean, flash: boolean, timeSec: number): void {
    this.indicator.clear();
    if (!target) return;
    const t = this.tileSize;
    const color = paletteColor(valid ? 'grass_3' : 'lava_1');
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 8);
    this.indicator
      .rect(target.tx * t + 1, target.ty * t + 1, t - 2, t - 2)
      .stroke({ width: flash ? 4 : 2, color, alpha: flash ? 1 : pulse });
    if (!valid) {
      const x = target.tx * t;
      const y = target.ty * t;
      this.indicator
        .moveTo(x + 10, y + 10)
        .lineTo(x + t - 10, y + t - 10)
        .moveTo(x + t - 10, y + 10)
        .lineTo(x + 10, y + t - 10)
        .stroke({ width: 2, color, alpha: 0.9 });
    }
  }

  /** Grid jangkauan: hanya digambar saat debug aktif. */
  drawRangeGrid(tiles: readonly TileRef[] | null): void {
    this.grid.clear();
    if (!tiles) return;
    const t = this.tileSize;
    for (const { tx, ty } of tiles) this.grid.rect(tx * t, ty * t, t, t);
    this.grid.fill({ color: paletteColor('white'), alpha: 0.16 });
    for (const { tx, ty } of tiles) this.grid.rect(tx * t, ty * t, t, t);
    this.grid.stroke({ width: 1, color: paletteColor('sun_1'), alpha: 0.55 });
  }

  /** Garis kilat putus-putus dari tangan ke target selama ekstensi Punch. */
  drawStreak(from: { x: number; y: number } | null, to: { x: number; y: number } | null): void {
    this.streak.clear();
    if (!from || !to) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const steps = Math.floor(length / 8);
    for (let i = 0; i < steps; i += 2) {
      const a = i / steps;
      const b = Math.min(1, (i + 1) / steps);
      this.streak.moveTo(from.x + dx * a, from.y + dy * a).lineTo(from.x + dx * b, from.y + dy * b);
    }
    this.streak.stroke({ width: 3, color: paletteColor('sun_2'), alpha: 0.9 });
  }

  spawnSpark(x: number, y: number): void {
    const sprite = new Sprite(frameTexture(this.misc, 'fx/spark_0'));
    sprite.anchor.set(0.5);
    sprite.position.set(x, y);
    sprite.scale.set(1.5);
    this.container.addChild(sprite);
    this.sparks.push({ sprite, age: 0 });
  }

  update(dtMs: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const spark = this.sparks[i] as { sprite: Sprite; age: number };
      spark.age += dtMs;
      const frame = Math.floor(spark.age / 60);
      if (frame > 2) {
        spark.sprite.destroy();
        this.sparks.splice(i, 1);
      } else {
        spark.sprite.texture = frameTexture(this.misc, `fx/spark_${frame}`);
      }
    }
  }
}
