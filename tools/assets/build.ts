import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { terrainFrameName } from '../../src/data/atlasNames';
import { CHARACTER_ANIMATIONS, CHARACTER_LAYERS } from '../../src/data/characterAnimations';
import { type AtlasResult, atlasToJson, packAtlas } from './lib/atlas';
import type { PixelCanvas } from './lib/canvas';
import { paletteMarkdown, spritesMarkdown } from './lib/docs';
import { Palette } from './lib/palette';
import { buildHills, buildClouds, buildSun } from './sprites/background';
import { buildCharacterFrames } from './sprites/character';
import { blockIcon, buildSparks, buildUiIcons, dropSprite } from './sprites/misc';
import { buildCrackFrames, buildTerrainFrames } from './sprites/terrain';
import { buildTreeFrames } from './sprites/trees';
import { buildCharacterSheet, buildScenePreview } from './sheets/preview';
import { buildSwatchSheet } from './sheets/swatch';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PALETTE_PATH = join(ROOT, 'tools', 'assets', 'palette.json');

export type BuildOutput =
  | { path: string; kind: 'png'; width: number; height: number; rgba: Uint8Array }
  | { path: string; kind: 'text'; text: string };

export interface AtlasInfo {
  readonly name: string;
  readonly atlas: AtlasResult;
}

export interface BuildResult {
  readonly palette: Palette;
  readonly atlases: readonly AtlasInfo[];
  readonly standalone: Record<string, PixelCanvas>;
  readonly outputs: readonly BuildOutput[];
}

const png = (path: string, canvas: PixelCanvas): BuildOutput => ({
  path,
  kind: 'png',
  width: canvas.width,
  height: canvas.height,
  rgba: canvas.toRGBA(),
});

const toFrames = (record: Record<string, PixelCanvas>): { name: string; canvas: PixelCanvas }[] =>
  Object.entries(record).map(([name, canvas]) => ({ name, canvas }));

interface BlockJson {
  itemId: string;
  sprite: string;
}

/** Membangun seluruh aset di memori. Murni dan deterministik. */
export function buildAssets(palette: Palette = Palette.load(PALETTE_PATH)): BuildResult {
  const terrain = { ...buildTerrainFrames(palette), ...buildCrackFrames(palette) };
  const character = buildCharacterFrames(palette);
  const trees = buildTreeFrames(palette);
  const hills = buildHills(palette);
  const sun = buildSun(palette);
  const clouds = buildClouds(palette);
  const sparks = buildSparks(palette);

  const blocks = JSON.parse(
    readFileSync(join(ROOT, 'src/data/definitions/blocks.json'), 'utf8'),
  ) as BlockJson[];
  const misc: Record<string, PixelCanvas> = { ...buildUiIcons(palette), ...sparks, 'bg/sun': sun };
  clouds.forEach((cloud, i) => (misc[`bg/cloud_${i}`] = cloud));
  let firstDrop: PixelCanvas | undefined;
  for (const block of blocks) {
    const interior = terrain[terrainFrameName(block.sprite, 0, 0)] as PixelCanvas;
    misc[`icons/${block.itemId}`] = blockIcon(palette, interior);
    const drop = dropSprite(palette, interior);
    misc[`drops/${block.itemId}`] = drop;
    firstDrop ??= drop;
  }

  const atlases: AtlasInfo[] = [
    { name: 'terrain', atlas: packAtlas(toFrames(terrain), { maxWidth: 512, padding: 1 }) },
    { name: 'character', atlas: packAtlas(toFrames(character), { maxWidth: 1024, padding: 1 }) },
    { name: 'trees', atlas: packAtlas(toFrames(trees), { maxWidth: 512, padding: 1 }) },
    { name: 'misc', atlas: packAtlas(toFrames(misc), { maxWidth: 256, padding: 1 }) },
  ];

  const preview = {
    palette,
    terrain,
    character,
    trees,
    hills,
    sun,
    clouds,
    sparks,
    drop: firstDrop as PixelCanvas,
  };

  const outputs: BuildOutput[] = [];
  for (const { name, atlas } of atlases) {
    outputs.push({
      path: `public/assets/${name}.png`,
      kind: 'png',
      width: atlas.width,
      height: atlas.height,
      rgba: atlas.rgba,
    });
    outputs.push({
      path: `public/assets/${name}.json`,
      kind: 'text',
      text: atlasToJson(atlas, palette.version, `${name}.png`),
    });
  }
  outputs.push(png('public/assets/bg-hills-far.png', hills.far));
  outputs.push(png('public/assets/bg-hills-near.png', hills.near));
  outputs.push({
    path: 'public/assets/animations.json',
    kind: 'text',
    text:
      JSON.stringify({ layers: CHARACTER_LAYERS, animations: CHARACTER_ANIMATIONS }, null, 2) +
      '\n',
  });
  outputs.push(png('public/assets/palette-swatch.png', buildSwatchSheet(palette)));
  outputs.push(png('public/assets/preview-scene.png', buildScenePreview(preview, false)));
  outputs.push(png('public/assets/preview-debug-grid.png', buildScenePreview(preview, true)));
  outputs.push(png('public/assets/character-sheet.png', buildCharacterSheet(preview)));
  outputs.push({ path: 'docs/PALETTE.md', kind: 'text', text: paletteMarkdown(palette) });
  outputs.push({ path: 'docs/SPRITES.md', kind: 'text', text: spritesMarkdown(atlases) });

  return {
    palette,
    atlases,
    standalone: { 'bg-hills-far': hills.far, 'bg-hills-near': hills.near },
    outputs,
  };
}
