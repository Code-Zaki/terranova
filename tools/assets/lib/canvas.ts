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
  blit(source: PixelCanvas, dx: number, dy: number): void {
    for (let y = 0; y < source.height; y++) {
      for (let x = 0; x < source.width; x++) {
        const key = source.get(x, y);
        if (key !== null) this.set(x + dx, y + dy, key);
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
