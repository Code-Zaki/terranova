import { Assets, type Spritesheet, type Texture, TextureStyle } from 'pixi.js';
import type { CharacterAnimation } from '../data/characterAnimations';

// Pixel art: tanpa interpolasi. Harus diset sebelum tekstur dimuat.
TextureStyle.defaultOptions.scaleMode = 'nearest';

export interface AnimationsSpec {
  readonly layers: readonly string[];
  readonly animations: Record<CharacterAnimation, { frames: number; frameMs: number }>;
}

export interface GameAssets {
  readonly terrain: Spritesheet;
  readonly character: Spritesheet;
  readonly trees: Spritesheet;
  readonly misc: Spritesheet;
  readonly hillsFar: Texture;
  readonly hillsNear: Texture;
  readonly animations: AnimationsSpec;
  readonly baseUrl: string;
}

export async function loadGameAssets(baseUrl: string): Promise<GameAssets> {
  const url = (name: string): string => `${baseUrl}assets/${name}`;
  const [terrain, character, trees, misc, hillsFar, hillsNear, animations] = await Promise.all([
    Assets.load<Spritesheet>(url('terrain.json')),
    Assets.load<Spritesheet>(url('character.json')),
    Assets.load<Spritesheet>(url('trees.json')),
    Assets.load<Spritesheet>(url('misc.json')),
    Assets.load<Texture>(url('bg-hills-far.png')),
    Assets.load<Texture>(url('bg-hills-near.png')),
    fetch(url('animations.json')).then((r) => r.json() as Promise<AnimationsSpec>),
  ]);
  for (const texture of [hillsFar, hillsNear]) texture.source.style.addressMode = 'repeat';
  return { terrain, character, trees, misc, hillsFar, hillsNear, animations, baseUrl };
}

export function frameTexture(sheet: Spritesheet, name: string): Texture {
  const texture = sheet.textures[name];
  if (!texture) throw new Error(`Frame '${name}' tidak ada di atlas.`);
  return texture;
}

export function frameNames(sheet: Spritesheet): Set<string> {
  return new Set(Object.keys(sheet.textures));
}
