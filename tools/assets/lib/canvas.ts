import type { Palette } from './palette';

/**
 * Kanvas piksel yang hanya menerima kunci warna dari palet. Menulis warna di luar
 * palet melempar galat, sehingga aset tidak mungkin memakai warna liar.
 */
export class PixelCanvas {
  private readonly cells: (string | null)[];

  constructor(
    readonly width: number,
    readonly height: number,
    readonly palette: Palette,
  ) {
    this.cells = new Array<string | null>(width * height).fill(null);
  }

  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.cells[y * this.width + x] ?? null;
  }

  set(x: number, y: number, key: string | null): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      throw new RangeError(`Piksel di luar kanvas: (${x}, ${y}) pada ${this.width}x${this.height}`);
    }
    if (key !== null) this.palette.get(key);
    this.cells[y * this.width + x] = key;
  }

  rect(x: number, y: number, w: number, h: number, key: string | null): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, key);
    }
  }

  /** Garis horizontal atau vertikal sepanjang `length` piksel. */
  line(x: number, y: number, length: number, horizontal: boolean, key: string | null): void {
    if (horizontal) this.rect(x, y, length, 1, key);
    else this.rect(x, y, 1, length, key);
  }

  /** Set dengan pembungkusan (wrap) agar pola dapat diulang tanpa sambungan. */
  wrapSet(x: number, y: number, key: string | null): void {
    const wx = ((x % this.width) + this.width) % this.width;
    const wy = ((y % this.height) + this.height) % this.height;
    this.set(wx, wy, key);
  }

  wrapRect(x: number, y: number, w: number, h: number, key: string | null): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.wrapSet(xx, yy, key);
  }

  /** Garis Bresenham 1 piksel. */
  stroke(x0: number, y0: number, x1: number, y1: number, key: string | null, wrap = false): void {
    let x = x0;
    let y = y0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (wrap) this.wrapSet(x, y, key);
      else if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.set(x, y, key);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Elips terisi (pusat dan radius dalam piksel; sampel di tengah piksel). */
  ellipse(cx: number, cy: number, rx: number, ry: number, key: string | null): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1 && x >= 0 && y >= 0 && x < this.width && y < this.height) {
          this.set(x, y, key);
        }
      }
    }
  }

  clone(): PixelCanvas {
    const copy = new PixelCanvas(this.width, this.height, this.palette);
    copy.cells.splice(0, copy.cells.length, ...this.cells);
    return copy;
  }

  flipH(): PixelCanvas {
    const out = new PixelCanvas(this.width, this.height, this.palette);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) out.set(this.width - 1 - x, y, this.get(x, y));
    }
    return out;
  }

  /** Mengecilkan 2x: tiap blok 2x2 diwakili warna yang paling sering muncul. */
  downsample2(): PixelCanvas {
    const out = new PixelCanvas(this.width >> 1, this.height >> 1, this.palette);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        const counts = new Map<string, number>();
        for (const [ox, oy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ] as const) {
          const key = this.get(x * 2 + ox, y * 2 + oy);
          if (key !== null) counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        let best: string | null = null;
        let bestCount = 0;
        for (const [key, count] of counts) {
          if (count > bestCount) {
            best = key;
            bestCount = count;
          }
        }
        out.set(x, y, bestCount >= 2 ? best : null);
      }
    }
    return out;
  }

  /** Jumlah warna berbeda yang dipakai. */
  distinctColors(): number {
    return new Set(this.cells.filter((c): c is string => c !== null)).size;
  }

  fill(key: string | null): void {
    this.cells.fill(null);
    if (key !== null) this.rect(0, 0, this.width, this.height, key);
  }

  /** Menambah outline 1 piksel di sekitar bentuk (tetangga 4 arah yang masih kosong). */
  outline(key: string): void {
    const marks: [number, number][] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== null) continue;
        if (
          this.get(x - 1, y) !== null ||
          this.get(x + 1, y) !== null ||
          this.get(x, y - 1) !== null ||
          this.get(x, y + 1) !== null
        ) {
          marks.push([x, y]);
        }
      }
    }
    for (const [x, y] of marks) this.set(x, y, key);
  }

  /** Menyalin piksel tidak kosong dari kanvas lain. */
  blit(source: PixelCanvas, dx: number, dy: number, clip = false): void {
    for (let y = 0; y < source.height; y++) {
      for (let x = 0; x < source.width; x++) {
        const key = source.get(x, y);
        if (key === null) continue;
        if (clip && (x + dx < 0 || y + dy < 0 || x + dx >= this.width || y + dy >= this.height))
          continue;
        this.set(x + dx, y + dy, key);
      }
    }
  }

  /** Perbesaran nearest-neighbor dengan faktor bulat. */
  scaled(factor: number): PixelCanvas {
    if (!Number.isInteger(factor) || factor < 1) throw new RangeError('factor harus bulat >= 1');
    const out = new PixelCanvas(this.width * factor, this.height * factor, this.palette);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        out.set(x, y, this.get(Math.floor(x / factor), Math.floor(y / factor)));
      }
    }
    return out;
  }

  toRGBA(): Uint8Array {
    const data = new Uint8Array(this.width * this.height * 4);
    this.cells.forEach((key, index) => {
      if (key === null) return;
      data.set(this.palette.get(key).rgba, index * 4);
    });
    return data;
  }
}
