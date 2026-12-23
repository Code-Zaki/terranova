import { type Bounds, assertValidBounds, boundsContains, chunkRange } from './bounds';
import {
  type ChunkCoord,
  chunkKey,
  chunkKeyToCoord,
  localIndex,
  tileToChunk,
  tileToLocal,
} from './coords';

export const Layer = { Foreground: 0, Background: 1 } as const;
export type LayerId = (typeof Layer)[keyof typeof Layer];

/** ID tile 0 selalu berarti kosong (udara). */
export const TILE_AIR = 0;
export const MAX_TILE_ID = 0xffff;
/** Nilai kembalian getTile untuk koordinat di luar batas dunia. */
export const OUT_OF_BOUNDS = -1;

/** Data jarang per tile (tanaman, timestamp, kunci). */
export type TileMeta = Readonly<Record<string, string | number | boolean>>;

export class Chunk {
  readonly foreground: Uint16Array;
  readonly background: Uint16Array;
  /** Bertambah setiap ada perubahan; dipakai renderer untuk membangun ulang chunk. */
  version = 0;
  dirty = false;
  private readonly meta = new Map<number, TileMeta>();

  constructor(
    readonly cx: number,
    readonly cy: number,
    readonly size: number,
  ) {
    this.foreground = new Uint16Array(size * size);
    this.background = new Uint16Array(size * size);
  }

  layerData(layer: LayerId): Uint16Array {
    return layer === Layer.Foreground ? this.foreground : this.background;
  }

  get(layer: LayerId, lx: number, ly: number): number {
    return this.layerData(layer)[localIndex(lx, ly, this.size)] ?? TILE_AIR;
  }

  /** Mengembalikan true bila nilai berubah. */
  set(layer: LayerId, lx: number, ly: number, id: number): boolean {
    const data = this.layerData(layer);
    const index = localIndex(lx, ly, this.size);
    if (data[index] === id) return false;
    data[index] = id;
    this.touch();
    return true;
  }

  getMeta(layer: LayerId, lx: number, ly: number): TileMeta | undefined {
    return this.meta.get(this.metaKey(layer, lx, ly));
  }

  setMeta(layer: LayerId, lx: number, ly: number, value: TileMeta): void {
    this.meta.set(this.metaKey(layer, lx, ly), value);
    this.touch();
  }

  deleteMeta(layer: LayerId, lx: number, ly: number): boolean {
    const removed = this.meta.delete(this.metaKey(layer, lx, ly));
    if (removed) this.touch();
    return removed;
  }

  get metaCount(): number {
    return this.meta.size;
  }

  markClean(): void {
    this.dirty = false;
  }

  private metaKey(layer: LayerId, lx: number, ly: number): number {
    return layer * this.size * this.size + localIndex(lx, ly, this.size);
  }

  private touch(): void {
    this.version++;
    this.dirty = true;
  }
}

export interface TileGridOptions {
  readonly chunkSize: number;
  readonly bounds: Bounds;
}

/**
 * Grid tile dua layer berbasis chunk. Koordinat bertanda: titik (0,0) tetap
 * dan ekspansi ke kiri/atas menghasilkan koordinat negatif. Chunk dialokasikan
 * secara lazy saat ada data non-kosong.
 */
export class TileGrid {
  readonly chunkSize: number;
  private readonly bounds_: Bounds;
  private readonly store = new Map<number, Chunk>();

  constructor(options: TileGridOptions) {
    assertValidBounds(options.bounds, options.chunkSize);
    this.chunkSize = options.chunkSize;
    this.bounds_ = options.bounds;
  }

  get bounds(): Bounds {
    return this.bounds_;
  }

  get chunkCount(): number {
    return this.store.size;
  }

  inBounds(x: number, y: number): boolean {
    return Number.isInteger(x) && Number.isInteger(y) && boundsContains(this.bounds_, x, y);
  }

  getTile(layer: LayerId, x: number, y: number): number {
    if (!this.inBounds(x, y)) return OUT_OF_BOUNDS;
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    const chunk = this.store.get(chunkKey(cx, cy));
    if (!chunk) return TILE_AIR;
    const { lx, ly } = tileToLocal(x, y, this.chunkSize);
    return chunk.get(layer, lx, ly);
  }

  /** Mengembalikan false bila koordinat di luar batas atau id tidak valid. */
  setTile(layer: LayerId, x: number, y: number, id: number): boolean {
    if (!this.inBounds(x, y)) return false;
    if (!Number.isInteger(id) || id < TILE_AIR || id > MAX_TILE_ID) return false;
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    let chunk = this.store.get(chunkKey(cx, cy));
    if (!chunk) {
      if (id === TILE_AIR) return true;
      chunk = this.allocate(cx, cy);
    }
    const { lx, ly } = tileToLocal(x, y, this.chunkSize);
    chunk.set(layer, lx, ly, id);
    return true;
  }

  getTileMeta(layer: LayerId, x: number, y: number): TileMeta | undefined {
    if (!this.inBounds(x, y)) return undefined;
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    const { lx, ly } = tileToLocal(x, y, this.chunkSize);
    return this.store.get(chunkKey(cx, cy))?.getMeta(layer, lx, ly);
  }

  setTileMeta(layer: LayerId, x: number, y: number, value: TileMeta): boolean {
    if (!this.inBounds(x, y)) return false;
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    const { lx, ly } = tileToLocal(x, y, this.chunkSize);
    const chunk = this.store.get(chunkKey(cx, cy)) ?? this.allocate(cx, cy);
    chunk.setMeta(layer, lx, ly, value);
    return true;
  }

  deleteTileMeta(layer: LayerId, x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    const { lx, ly } = tileToLocal(x, y, this.chunkSize);
    return this.store.get(chunkKey(cx, cy))?.deleteMeta(layer, lx, ly) ?? false;
  }

  getChunk(cx: number, cy: number): Chunk | undefined {
    return this.store.get(chunkKey(cx, cy));
  }

  chunkAt(x: number, y: number): Chunk | undefined {
    const { cx, cy } = tileToChunk(x, y, this.chunkSize);
    return this.store.get(chunkKey(cx, cy));
  }

  /** Chunk yang sudah dialokasikan, berurutan menurut (cy, cx) agar deterministik. */
  chunks(): Chunk[] {
    return [...this.store.values()].sort((a, b) => a.cy - b.cy || a.cx - b.cx);
  }

  dirtyChunks(): Chunk[] {
    return this.chunks().filter((chunk) => chunk.dirty);
  }

  clearDirty(): void {
    for (const chunk of this.store.values()) chunk.markClean();
  }

  /** Semua koordinat chunk yang menutupi batas dunia (teralokasi atau tidak). */
  chunkCoordsInBounds(): ChunkCoord[] {
    const { minCx, minCy, maxCx, maxCy } = chunkRange(this.bounds_, this.chunkSize);
    const coords: ChunkCoord[] = [];
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) coords.push({ cx, cy });
    }
    return coords;
  }

  private allocate(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy);
    const chunk = new Chunk(cx, cy, this.chunkSize);
    this.store.set(key, chunk);
    return chunk;
  }
}

export { chunkKeyToCoord };
