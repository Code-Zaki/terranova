import type { PixelCanvas } from './canvas';

export interface AtlasFrame {
  readonly name: string;
  /** Posisi dan ukuran area gambar (tanpa padding). */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface AtlasResult {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly frames: readonly AtlasFrame[];
  readonly padding: number;
}

export interface AtlasOptions {
  readonly maxWidth: number;
  /** Lebar ekstrusi tepi (piksel) di sekeliling setiap frame. */
  readonly padding: number;
}

const nextPowerOfTwo = (n: number): number => 2 ** Math.ceil(Math.log2(Math.max(1, n)));

/**
 * Menyusun frame ke satu atlas dengan packing rak (shelf) yang deterministik.
 * Tepi setiap frame diekstrusi sebesar `padding` agar skala pecahan tidak
 * memunculkan garis celah antar tile.
 */
export function packAtlas(
  inputs: readonly { name: string; canvas: PixelCanvas }[],
  options: AtlasOptions,
): AtlasResult {
  const { maxWidth, padding } = options;
  const sorted = [...inputs].sort(
    (a, b) => b.canvas.height - a.canvas.height || a.name.localeCompare(b.name),
  );

  const placements: { name: string; canvas: PixelCanvas; cellX: number; cellY: number }[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let shelfHeight = 0;
  for (const input of sorted) {
    const cellW = input.canvas.width + padding * 2;
    const cellH = input.canvas.height + padding * 2;
    if (cellW > maxWidth) throw new Error(`Frame '${input.name}' lebih lebar dari atlas.`);
    if (cursorX + cellW > maxWidth) {
      cursorY += shelfHeight;
      cursorX = 0;
      shelfHeight = 0;
    }
    placements.push({ name: input.name, canvas: input.canvas, cellX: cursorX, cellY: cursorY });
    cursorX += cellW;
    shelfHeight = Math.max(shelfHeight, cellH);
  }

  const width = maxWidth;
  const height = nextPowerOfTwo(cursorY + shelfHeight);
  const rgba = new Uint8Array(width * height * 4);
  const frames: AtlasFrame[] = [];

  for (const place of placements) {
    const { canvas } = place;
    const src = canvas.toRGBA();
    for (let y = -padding; y < canvas.height + padding; y++) {
      for (let x = -padding; x < canvas.width + padding; x++) {
        const sx = Math.min(canvas.width - 1, Math.max(0, x));
        const sy = Math.min(canvas.height - 1, Math.max(0, y));
        const from = (sy * canvas.width + sx) * 4;
        const to = ((place.cellY + padding + y) * width + (place.cellX + padding + x)) * 4;
        rgba.set(src.subarray(from, from + 4), to);
      }
    }
    frames.push({
      name: place.name,
      x: place.cellX + padding,
      y: place.cellY + padding,
      w: canvas.width,
      h: canvas.height,
    });
  }
  frames.sort((a, b) => a.name.localeCompare(b.name));
  return { width, height, rgba, frames, padding };
}

/** JSON atlas kompatibel dengan format spritesheet PixiJS. */
export function atlasToJson(atlas: AtlasResult, paletteVersion: number, image: string): string {
  const frames: Record<string, unknown> = {};
  for (const f of atlas.frames) {
    frames[f.name] = {
      frame: { x: f.x, y: f.y, w: f.w, h: f.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h },
      sourceSize: { w: f.w, h: f.h },
    };
  }
  return (
    JSON.stringify(
      {
        frames,
        meta: {
          app: 'terranova-assets',
          version: '1',
          image,
          format: 'RGBA8888',
          size: { w: atlas.width, h: atlas.height },
          scale: '1',
          padding: atlas.padding,
          extrude: true,
          paletteVersion,
        },
      },
      null,
      2,
    ) + '\n'
  );
}
