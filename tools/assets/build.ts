import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AtlasResult, atlasToJson, packAtlas } from './lib/atlas';
import type { PixelCanvas } from './lib/canvas';
import { paletteMarkdown, spritesMarkdown } from './lib/docs';
import { Palette } from './lib/palette';
import { CHARACTER_LAYERS, buildCharacterLayers, characterFrameName } from './sprites/character';
import { buildTiles } from './sprites/tiles';
import { buildStyleSheet } from './sheets/stylesheet';
import { buildSwatchSheet } from './sheets/swatch';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PALETTE_PATH = join(ROOT, 'tools', 'assets', 'palette.json');

export type BuildOutput =
  | { path: string; kind: 'png'; width: number; height: number; rgba: Uint8Array }
  | { path: string; kind: 'text'; text: string };

export interface BuildResult {
  readonly palette: Palette;
  readonly atlas: AtlasResult;
  readonly outputs: readonly BuildOutput[];
}

const png = (path: string, canvas: PixelCanvas): BuildOutput => ({
  path,
  kind: 'png',
  width: canvas.width,
  height: canvas.height,
  rgba: canvas.toRGBA(),
});

/** Membangun seluruh aset di memori. Murni dan deterministik. */
export function buildAssets(palette: Palette = Palette.load(PALETTE_PATH)): BuildResult {
  const frames: { name: string; canvas: PixelCanvas }[] = [];
  for (const [name, canvas] of Object.entries(buildTiles(palette))) frames.push({ name, canvas });
  const layers = buildCharacterLayers(palette);
  for (const layer of CHARACTER_LAYERS) {
    frames.push({ name: characterFrameName(layer), canvas: layers[layer] });
  }
  const atlas = packAtlas(frames, { maxWidth: 128, padding: 1 });

  const outputs: BuildOutput[] = [
    {
      path: 'public/assets/atlas.png',
      kind: 'png',
      width: atlas.width,
      height: atlas.height,
      rgba: atlas.rgba,
    },
    { path: 'public/assets/atlas.json', kind: 'text', text: atlasToJson(atlas, palette.version) },
    png('public/assets/palette-swatch.png', buildSwatchSheet(palette)),
    png('public/assets/stylesheet.png', buildStyleSheet(palette)),
    { path: 'docs/PALETTE.md', kind: 'text', text: paletteMarkdown(palette) },
    { path: 'docs/SPRITES.md', kind: 'text', text: spritesMarkdown(atlas) },
  ];
  return { palette, atlas, outputs };
}
