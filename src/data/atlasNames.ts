/** Konvensi nama frame atlas untuk terrain autotile (dipakai generator dan renderer). */
export const AUTOTILE_VARIANTS = 3;

export function terrainFrameName(sprite: string, mask: number, variant: number): string {
  return mask === 0 ? `${sprite}/m0v${variant}` : `${sprite}/m${mask}`;
}

export function autotileFrameNames(sprite: string): string[] {
  const names: string[] = [];
  for (let v = 0; v < AUTOTILE_VARIANTS; v++) names.push(terrainFrameName(sprite, 0, v));
  for (let m = 1; m < 16; m++) names.push(terrainFrameName(sprite, m, 0));
  return names;
}
