/** Spesifikasi animasi karakter: dibaca oleh generator aset dan renderer. */
export const CHARACTER_LAYERS = [
  'body',
  'shoes',
  'pants',
  'shirt',
  'face',
  'hair',
  'arm_skin',
  'arm_sleeve',
] as const;
export type CharacterLayer = (typeof CHARACTER_LAYERS)[number];

export const CHARACTER_ANIMATIONS = {
  idle: { frames: 2, frameMs: 500 },
  walk: { frames: 4, frameMs: 120 },
  run: { frames: 6, frameMs: 80 },
  jump: { frames: 2, frameMs: 0 },
  fall: { frames: 2, frameMs: 0 },
  punch_h: { frames: 4, frameMs: 0 },
  punch_up: { frames: 4, frameMs: 0 },
  punch_down: { frames: 4, frameMs: 0 },
} as const;
export type CharacterAnimation = keyof typeof CHARACTER_ANIMATIONS;

export function characterFrameName(
  animation: CharacterAnimation,
  frame: number,
  layer: CharacterLayer,
): string {
  return `char/${animation}/${frame}/${layer}`;
}
