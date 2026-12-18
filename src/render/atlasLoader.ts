import { Assets, type Spritesheet, type Texture, TextureStyle } from 'pixi.js';

// Pixel art: tanpa interpolasi. Harus diset sebelum tekstur dimuat.
TextureStyle.defaultOptions.scaleMode = 'nearest';

export async function loadAtlas(url: string): Promise<Spritesheet> {
  return Assets.load<Spritesheet>(url);
}

export function frameTexture(sheet: Spritesheet, name: string): Texture {
  const texture = sheet.textures[name];
  if (!texture) throw new Error(`Frame '${name}' tidak ada di atlas.`);
  return texture;
}

export function frameNames(sheet: Spritesheet): Set<string> {
  return new Set(Object.keys(sheet.textures));
}
