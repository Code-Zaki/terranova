import { Container, Sprite, type Spritesheet } from 'pixi.js';
import { edgeMask, variantIndex } from '../core/world/autotile';
import { chunkKey, tileToChunk } from '../core/world/coords';
import { Layer, type TileGrid } from '../core/world/tileGrid';
import type { BlockTable } from '../core/world/blockTable';
import { AUTOTILE_VARIANTS, terrainFrameName } from '../data/atlasNames';
import { frameTexture } from './assets';

export interface TileSpriteDef {
  readonly sprite: string;
  readonly autotile: boolean;
}

export interface ViewRect {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/**
 * Renderer terrain: satu container per chunk berisi sprite tile (autotile dipilih dari 4 tetangga,
 * varian dari hash koordinat). Chunk dibangun ulang hanya saat tile atau tetangganya berubah,
 * dan chunk di luar layar disembunyikan (culling).
 */
export class WorldRenderer {
  readonly container = new Container();
  readonly crackLayer = new Container();
  private readonly chunks = new Map<number, Container>();
  private readonly dirty = new Set<number>();
  private readonly cracks = new Map<number, Sprite>();

  constructor(
    private readonly grid: TileGrid,
    private readonly blocks: BlockTable,
    private readonly defs: ReadonlyMap<number, TileSpriteDef>,
    private readonly sheet: Spritesheet,
    private readonly tileSize: number,
  ) {
    this.container.addChild(this.crackLayer);
    for (const { cx, cy } of grid.chunkCoordsInBounds()) this.dirty.add(chunkKey(cx, cy));
  }

  /** Menandai chunk tile dan tetangganya (bagi autotile) untuk dibangun ulang. */
  invalidateTile(x: number, y: number): void {
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const { cx, cy } = tileToChunk(x + dx, y + dy, this.grid.chunkSize);
      this.dirty.add(chunkKey(cx, cy));
    }
  }

  /** Menampilkan overlay retak pada tile menurut progres hit; stage null menghapusnya. */
  setCrack(tx: number, ty: number, stage: number | null): void {
    const key = ty * 100000 + tx;
    const existing = this.cracks.get(key);
    if (stage === null) {
      if (existing) {
        existing.destroy();
        this.cracks.delete(key);
      }
      return;
    }
    const texture = frameTexture(this.sheet, `tiles/crack/${stage}`);
    if (existing) {
      existing.texture = texture;
      return;
    }
    const sprite = new Sprite(texture);
    sprite.position.set(tx * this.tileSize, ty * this.tileSize);
    this.crackLayer.addChild(sprite);
    this.cracks.set(key, sprite);
  }

  update(view: ViewRect): void {
    const size = this.grid.chunkSize * this.tileSize;
    for (const { cx, cy } of this.grid.chunkCoordsInBounds()) {
      const key = chunkKey(cx, cy);
      const x0 = cx * size;
      const y0 = cy * size;
      const visible =
        x0 < view.maxX && x0 + size > view.minX && y0 < view.maxY && y0 + size > view.minY;
      let chunk = this.chunks.get(key);
      if (!visible) {
        if (chunk) chunk.visible = false;
        continue;
      }
      if (!chunk || this.dirty.has(key)) {
        chunk = this.rebuild(cx, cy, chunk);
        this.dirty.delete(key);
      }
      chunk.visible = true;
    }
  }

  private rebuild(cx: number, cy: number, existing: Container | undefined): Container {
    const key = chunkKey(cx, cy);
    const chunk = existing ?? new Container();
    if (!existing) {
      this.chunks.set(key, chunk);
      this.container.addChildAt(chunk, 0);
    }
    for (const child of chunk.removeChildren()) child.destroy();
    const size = this.grid.chunkSize;
    for (let ly = 0; ly < size; ly++) {
      for (let lx = 0; lx < size; lx++) {
        const x = cx * size + lx;
        const y = cy * size + ly;
        const id = this.grid.getTile(Layer.Foreground, x, y);
        if (id <= 0) continue;
        const def = this.defs.get(id);
        if (!def) continue;
        const name = def.autotile
          ? terrainFrameName(
              def.sprite,
              edgeMask(this.grid, this.blocks, x, y),
              variantIndex(x, y, AUTOTILE_VARIANTS),
            )
          : def.sprite;
        const sprite = new Sprite(frameTexture(this.sheet, name));
        sprite.position.set(x * this.tileSize, y * this.tileSize);
        chunk.addChild(sprite);
      }
    }
    return chunk;
  }
}
