import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { type GameAssets, frameTexture } from './assets';
import { paletteColor } from './colors';

interface CloudSpec {
  readonly x: number;
  readonly y: number;
  readonly kind: number;
  readonly speed: number;
}

const CLOUDS: readonly CloudSpec[] = [
  { x: 0.05, y: 0.12, kind: 0, speed: 5 },
  { x: 0.3, y: 0.28, kind: 1, speed: 3 },
  { x: 0.52, y: 0.08, kind: 2, speed: 4 },
  { x: 0.72, y: 0.3, kind: 0, speed: 6 },
  { x: 0.9, y: 0.18, kind: 1, speed: 3.5 },
  { x: 0.15, y: 0.4, kind: 2, speed: 2.5 },
];

/** Latar berlapis (langit berpita, matahari, awan, dua lapis perbukitan) dalam ruang layar dengan parallax. */
export class BackgroundRenderer {
  readonly container = new Container();
  private readonly sky = new Graphics();
  private readonly sun: Sprite;
  private readonly clouds: Sprite[];
  private readonly farFill = new Graphics();
  private readonly nearFill = new Graphics();
  private readonly far: TilingSprite;
  private readonly near: TilingSprite;
  private lastSize = '';

  constructor(assets: GameAssets) {
    this.sun = new Sprite(frameTexture(assets.misc, 'bg/sun'));
    this.sun.anchor.set(0.5);
    this.clouds = CLOUDS.map((c) => new Sprite(frameTexture(assets.misc, `bg/cloud_${c.kind}`)));
    this.far = new TilingSprite({
      texture: assets.hillsFar,
      width: 1,
      height: assets.hillsFar.height,
    });
    this.near = new TilingSprite({
      texture: assets.hillsNear,
      width: 1,
      height: assets.hillsNear.height,
    });
    this.container.addChild(
      this.sky,
      this.sun,
      ...this.clouds,
      this.farFill,
      this.far,
      this.nearFill,
      this.near,
    );
  }

  /**
   * @param pixel ukuran 1 piksel latar dalam piksel CSS (2 piksel dunia pada skala dasar)
   * @param scale skala dunia ke layar (piksel CSS per piksel dunia)
   */
  update(
    viewW: number,
    viewH: number,
    cam: { x: number; y: number },
    scale: number,
    pixel: number,
    horizonWorldY: number,
    timeSec: number,
  ): void {
    const size = `${Math.round(viewW)}x${Math.round(viewH)}`;
    if (size !== this.lastSize) {
      this.lastSize = size;
      this.sky.clear();
      this.sky.rect(0, 0, viewW, viewH * 0.34).fill(paletteColor('sky_0'));
      this.sky.rect(0, viewH * 0.34, viewW, viewH * 0.36).fill(paletteColor('sky_1'));
      this.sky.rect(0, viewH * 0.7, viewW, viewH * 0.3 + 2).fill(paletteColor('sky_2'));
    }
    this.sun.scale.set(pixel);
    this.sun.position.set(viewW * 0.8, viewH * 0.17);

    this.clouds.forEach((cloud, i) => {
      const spec = CLOUDS[i] as CloudSpec;
      cloud.scale.set(pixel);
      const span = viewW + cloud.width + 40;
      const raw = spec.x * span + timeSec * spec.speed * pixel - cam.x * scale * 0.04;
      cloud.position.set((((raw % span) + span) % span) - cloud.width, spec.y * viewH);
    });

    this.layer(
      this.far,
      this.farFill,
      'hill_1',
      0.3,
      viewW,
      viewH,
      cam,
      scale,
      pixel,
      horizonWorldY - 40,
    );
    this.layer(
      this.near,
      this.nearFill,
      'hill_0',
      0.55,
      viewW,
      viewH,
      cam,
      scale,
      pixel,
      horizonWorldY + 4,
    );
  }

  private layer(
    tiling: TilingSprite,
    fill: Graphics,
    fillColor: string,
    factor: number,
    viewW: number,
    viewH: number,
    cam: { x: number; y: number },
    scale: number,
    pixel: number,
    anchorWorldY: number,
  ): void {
    const height = tiling.texture.height * pixel;
    const bottom = viewH / 2 + (anchorWorldY - cam.y) * scale * factor + 24 * pixel;
    tiling.width = viewW;
    tiling.height = height;
    tiling.tileScale.set(pixel);
    tiling.tilePosition.set(-cam.x * scale * factor, 0);
    tiling.position.set(0, bottom - height);
    fill.clear();
    if (bottom < viewH)
      fill.rect(0, bottom - 1, viewW, viewH - bottom + 2).fill(paletteColor(fillColor));
  }
}
