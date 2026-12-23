import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { autotileFrameNames } from '../../src/data/atlasNames';
import {
  CHARACTER_ANIMATIONS,
  CHARACTER_LAYERS,
  characterFrameName,
} from '../../src/data/characterAnimations';
import { PALETTE_PATH, ROOT, buildAssets } from '../../tools/assets/build';
import { PixelCanvas } from '../../tools/assets/lib/canvas';
import { Palette } from '../../tools/assets/lib/palette';
import { decodePng, encodePng } from '../../tools/assets/lib/png';
import { packAtlas } from '../../tools/assets/lib/atlas';
import { TREE_DEFS } from '../../tools/assets/sprites/trees';

const build = buildAssets();
const { palette } = build;
const hexOf = (rgba: Uint8Array, i: number): string =>
  '#' + [0, 1, 2].map((o) => (rgba[i + o] ?? 0).toString(16).padStart(2, '0')).join('');
const atlas = (name: string) => {
  const found = build.atlases.find((a) => a.name === name);
  if (!found) throw new Error(`atlas ${name} tidak ada`);
  return found.atlas;
};
const frame = (name: string, atlasName: string) => {
  const f = atlas(atlasName).frames.find((x) => x.name === name);
  if (!f) throw new Error(`frame ${name} tidak ada`);
  return f;
};

describe('palet v2', () => {
  it('valid: 81 warna dasar + 15 ramp kustomisasi, kunci dan hex unik', () => {
    expect(palette.version).toBe(2);
    expect(palette.base).toHaveLength(81);
    expect(palette.custom).toHaveLength(15);
    expect(new Set(palette.entries.map((e) => e.hex)).size).toBe(96);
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
    expect(() => canvas.set(9, 9, 'outline')).toThrow(RangeError);
  });

  it('seluruh piksel buram pada semua keluaran PNG memakai warna palet', () => {
    const allowed = palette.hexSet();
    const violations: string[] = [];
    for (const output of build.outputs) {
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
  it('terrain memiliki 16 frame autotile (3 varian interior) per material dan 4 overlay retak', () => {
    for (const sprite of ['tiles/dirt', 'tiles/grass', 'tiles/stone']) {
      for (const name of autotileFrameNames(sprite)) {
        const f = frame(name, 'terrain');
        expect([f.w, f.h]).toEqual([32, 32]);
      }
      expect(autotileFrameNames(sprite)).toHaveLength(18);
    }
    for (let i = 0; i < 4; i++) expect(frame(`tiles/crack/${i}`, 'terrain').w).toBe(32);
  });

  it('karakter: jumlah frame sesuai spesifikasi, semua lapisan 32x48', () => {
    const names = new Set(atlas('character').frames.map((f) => f.name));
    let total = 0;
    for (const [anim, spec] of Object.entries(CHARACTER_ANIMATIONS)) {
      for (let f = 0; f < spec.frames; f++) {
        for (const layer of CHARACTER_LAYERS) {
          const name = characterFrameName(anim as keyof typeof CHARACTER_ANIMATIONS, f, layer);
          expect(names.has(name), name).toBe(true);
          const fr = frame(name, 'character');
          expect([fr.w, fr.h]).toEqual([32, 48]);
          total++;
        }
      }
    }
    expect(total).toBe(28 * 8);
    expect(names.size).toBe(total);
  });

  it('pohon: tiga spesies dengan lima tahap, ukuran sesuai standar', () => {
    expect(TREE_DEFS).toHaveLength(3);
    for (const sp of TREE_DEFS) {
      const sizes = [32, 32, 32, 64, 64];
      const heights = [32, 32, 48, 64, 64];
      for (let stage = 0; stage < 5; stage++) {
        const f = frame(`trees/${sp.name}/stage${stage}`, 'trees');
        expect([f.w, f.h]).toEqual([sizes[stage], heights[stage]]);
      }
    }
  });

  it('misc: ikon item, drop 16x16, ikon UI 24x24, efek, latar', () => {
    for (const item of ['basic_dirt', 'basic_grass', 'basic_stone']) {
      expect(frame(`icons/${item}`, 'misc').w).toBe(32);
      expect([frame(`drops/${item}`, 'misc').w, frame(`drops/${item}`, 'misc').h]).toEqual([
        16, 16,
      ]);
    }
    for (const icon of ['arrow_left', 'arrow_right', 'arrow_up', 'glove']) {
      expect(frame(`ui/${icon}`, 'misc').w).toBe(24);
    }
    for (let i = 0; i < 3; i++) frame(`fx/spark_${i}`, 'misc');
    frame('bg/sun', 'misc');
  });

  it('setiap atlas maksimum 1024x1024 dan frame tidak saling tumpang tindih', () => {
    for (const { name, atlas: a } of build.atlases) {
      expect(a.width, name).toBeLessThanOrEqual(1024);
      expect(a.height, name).toBeLessThanOrEqual(1024);
      const cells = a.frames.map((f) => ({
        x0: f.x - a.padding,
        y0: f.y - a.padding,
        x1: f.x + f.w + a.padding,
        y1: f.y + f.h + a.padding,
      }));
      for (const c of cells) {
        expect(c.x0).toBeGreaterThanOrEqual(0);
        expect(c.x1).toBeLessThanOrEqual(a.width);
        expect(c.y1).toBeLessThanOrEqual(a.height);
      }
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const a1 = cells[i] as (typeof cells)[number];
          const b1 = cells[j] as (typeof cells)[number];
          expect(a1.x0 < b1.x1 && b1.x0 < a1.x1 && a1.y0 < b1.y1 && b1.y0 < a1.y1).toBe(false);
        }
      }
    }
  });

  it('padding 1 px adalah ekstrusi tepi frame (verifikasi per piksel, atlas terrain)', () => {
    const a = atlas('terrain');
    const px = (x: number, y: number): string =>
      [0, 1, 2, 3].map((o) => a.rgba[(y * a.width + x) * 4 + o] ?? 0).join(',');
    for (const f of a.frames) {
      for (let x = -1; x <= f.w; x++) {
        const sx = Math.min(f.w - 1, Math.max(0, x));
        expect(px(f.x + x, f.y - 1)).toBe(px(f.x + sx, f.y));
        expect(px(f.x + x, f.y + f.h)).toBe(px(f.x + sx, f.y + f.h - 1));
      }
      for (let y = 0; y < f.h; y++) {
        expect(px(f.x - 1, f.y + y)).toBe(px(f.x, f.y + y));
        expect(px(f.x + f.w, f.y + y)).toBe(px(f.x + f.w - 1, f.y + y));
      }
    }
  });

  it('packAtlas menolak frame yang lebih lebar dari atlas', () => {
    const wide = new PixelCanvas(200, 8, palette);
    expect(() => packAtlas([{ name: 'x', canvas: wide }], { maxWidth: 128, padding: 1 })).toThrow();
  });

  it('JSON atlas cocok dengan hasil packing dan format spritesheet PixiJS', () => {
    for (const { name, atlas: a } of build.atlases) {
      const json = JSON.parse(readFileSync(join(ROOT, `public/assets/${name}.json`), 'utf8')) as {
        frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
        meta: { image: string; size: { w: number; h: number }; padding: number };
      };
      expect(json.meta.image).toBe(`${name}.png`);
      expect(json.meta.size).toEqual({ w: a.width, h: a.height });
      for (const f of a.frames)
        expect(json.frames[f.name]?.frame).toEqual({ x: f.x, y: f.y, w: f.w, h: f.h });
    }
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
