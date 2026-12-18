import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PALETTE_PATH, ROOT, buildAssets } from '../../tools/assets/build';
import { PixelCanvas } from '../../tools/assets/lib/canvas';
import { Palette } from '../../tools/assets/lib/palette';
import { decodePng, encodePng } from '../../tools/assets/lib/png';
import { packAtlas } from '../../tools/assets/lib/atlas';
import {
  CHARACTER_HEIGHT,
  CHARACTER_LAYERS,
  CHARACTER_WIDTH,
} from '../../tools/assets/sprites/character';
import { TILE_SIZE } from '../../tools/assets/sprites/tiles';

const build = buildAssets();
const { palette, atlas } = build;
const hexOf = (rgba: Uint8Array, i: number): string =>
  '#' + [0, 1, 2].map((o) => (rgba[i + o] ?? 0).toString(16).padStart(2, '0')).join('');

describe('palet', () => {
  it('valid: kunci dan hex unik, 32 warna dasar + 15 ramp kustomisasi', () => {
    expect(palette.base).toHaveLength(32);
    expect(palette.custom).toHaveLength(15);
    expect(new Set(palette.entries.map((e) => e.hex)).size).toBe(47);
  });

  it('menolak hex tidak valid dan duplikat', () => {
    expect(
      () => new Palette(1, { base: [{ key: 'a', hex: '#12345', role: '' }], custom: [] }),
    ).toThrow();
    expect(
      () =>
        new Palette(1, {
          base: [
            { key: 'a', hex: '#112233', role: '' },
            { key: 'b', hex: '#112233', role: '' },
          ],
          custom: [],
        }),
    ).toThrow(/duplikat/);
  });
});

describe('generator aset menolak warna di luar palet', () => {
  it('PixelCanvas menolak kunci yang tidak ada di palet', () => {
    const canvas = new PixelCanvas(4, 4, palette);
    expect(() => canvas.set(0, 0, 'merah_liar')).toThrow(/di luar palet/);
    expect(() => canvas.rect(0, 0, 2, 2, 'merah_liar')).toThrow(/di luar palet/);
    expect(() => canvas.set(9, 9, 'ink')).toThrow(RangeError);
    canvas.set(0, 0, 'ink');
    expect(canvas.get(0, 0)).toBe('ink');
  });

  it('seluruh piksel buram pada semua keluaran PNG memakai warna palet', () => {
    const allowed = palette.hexSet();
    const pngs = build.outputs.filter((o) => o.kind === 'png');
    expect(pngs).toHaveLength(3);
    const violations: string[] = [];
    for (const output of pngs) {
      if (output.kind !== 'png') continue;
      for (let i = 0; i < output.rgba.length; i += 4) {
        const alpha = output.rgba[i + 3] ?? 0;
        if (alpha === 0) continue;
        if (alpha !== 255 || !allowed.has(hexOf(output.rgba, i))) {
          violations.push(`${output.path} piksel ${i / 4}`);
          if (violations.length > 5) break;
        }
      }
    }
    expect(violations).toEqual([]);
  });
});

describe('atlas', () => {
  const frame = (name: string) => {
    const f = atlas.frames.find((x) => x.name === name);
    if (!f) throw new Error(`frame ${name} tidak ada`);
    return f;
  };
  const px = (x: number, y: number): string =>
    [0, 1, 2, 3].map((o) => atlas.rgba[(y * atlas.width + x) * 4 + o] ?? 0).join(',');

  it('ukuran frame sesuai spesifikasi: tile 32x32, lapisan karakter 32x48', () => {
    for (const name of ['tiles/dirt', 'tiles/grass', 'tiles/stone']) {
      expect([frame(name).w, frame(name).h]).toEqual([TILE_SIZE, TILE_SIZE]);
    }
    for (const layer of CHARACTER_LAYERS) {
      const f = frame(`character/${layer}`);
      expect([f.w, f.h]).toEqual([CHARACTER_WIDTH, CHARACTER_HEIGHT]);
    }
    expect(atlas.frames).toHaveLength(9);
  });

  it('frame tidak saling tumpang tindih dan berada di dalam atlas', () => {
    const cells = atlas.frames.map((f) => ({
      x0: f.x - atlas.padding,
      y0: f.y - atlas.padding,
      x1: f.x + f.w + atlas.padding,
      y1: f.y + f.h + atlas.padding,
    }));
    for (const c of cells) {
      expect(c.x0).toBeGreaterThanOrEqual(0);
      expect(c.y0).toBeGreaterThanOrEqual(0);
      expect(c.x1).toBeLessThanOrEqual(atlas.width);
      expect(c.y1).toBeLessThanOrEqual(atlas.height);
    }
    cells.forEach((a, i) =>
      cells.slice(i + 1).forEach((b) => {
        const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
        expect(overlap).toBe(false);
      }),
    );
  });

  it('padding 1 px adalah ekstrusi tepi frame (verifikasi per piksel)', () => {
    expect(atlas.padding).toBe(1);
    for (const f of atlas.frames) {
      for (let x = -1; x <= f.w; x++) {
        const sx = Math.min(f.w - 1, Math.max(0, x));
        expect(px(f.x + x, f.y - 1), `${f.name} atas x=${x}`).toBe(px(f.x + sx, f.y));
        expect(px(f.x + x, f.y + f.h), `${f.name} bawah x=${x}`).toBe(px(f.x + sx, f.y + f.h - 1));
      }
      for (let y = 0; y < f.h; y++) {
        expect(px(f.x - 1, f.y + y), `${f.name} kiri y=${y}`).toBe(px(f.x, f.y + y));
        expect(px(f.x + f.w, f.y + y), `${f.name} kanan y=${y}`).toBe(px(f.x + f.w - 1, f.y + y));
      }
    }
  });

  it('packAtlas menolak frame yang lebih lebar dari atlas', () => {
    const wide = new PixelCanvas(200, 8, palette);
    expect(() => packAtlas([{ name: 'x', canvas: wide }], { maxWidth: 128, padding: 1 })).toThrow();
  });

  it('atlas.json cocok dengan hasil packing dan format spritesheet PixiJS', () => {
    const json = JSON.parse(readFileSync(join(ROOT, 'public/assets/atlas.json'), 'utf8')) as {
      frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
      meta: { image: string; size: { w: number; h: number }; padding: number; extrude: boolean };
    };
    expect(json.meta.image).toBe('atlas.png');
    expect(json.meta.size).toEqual({ w: atlas.width, h: atlas.height });
    expect(json.meta.padding).toBe(1);
    expect(json.meta.extrude).toBe(true);
    for (const f of atlas.frames)
      expect(json.frames[f.name]?.frame).toEqual({ x: f.x, y: f.y, w: f.w, h: f.h });
  });
});

describe('keluaran generator', () => {
  it('deterministik: dua kali build menghasilkan piksel dan teks identik', () => {
    const again = buildAssets(Palette.load(PALETTE_PATH));
    expect(again.outputs).toHaveLength(build.outputs.length);
    build.outputs.forEach((a, i) => {
      const b = again.outputs[i];
      expect(b?.path).toBe(a.path);
      if (a.kind === 'png' && b?.kind === 'png') {
        expect(Buffer.compare(Buffer.from(a.rgba), Buffer.from(b.rgba))).toBe(0);
      } else if (a.kind === 'text' && b?.kind === 'text') {
        expect(b.text).toBe(a.text);
      }
    });
  });

  it('file yang di-commit sinkron dengan generator (npm run assets sudah dijalankan)', () => {
    for (const output of build.outputs) {
      const target = join(ROOT, output.path);
      expect(existsSync(target), output.path).toBe(true);
      if (output.kind === 'text') {
        expect(readFileSync(target, 'utf8'), output.path).toBe(output.text);
      } else {
        const disk = decodePng(readFileSync(target));
        expect([disk.width, disk.height], output.path).toEqual([output.width, output.height]);
        expect(Buffer.compare(Buffer.from(disk.rgba), Buffer.from(output.rgba)), output.path).toBe(
          0,
        );
      }
    }
  });

  it('encode lalu decode PNG tidak mengubah piksel', () => {
    const rgba = new Uint8Array([10, 20, 30, 255, 0, 0, 0, 0]);
    const decoded = decodePng(encodePng(2, 1, rgba));
    expect(Array.from(decoded.rgba)).toEqual(Array.from(rgba));
  });
});
