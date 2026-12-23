import type { Spritesheet } from 'pixi.js';

/** Elemen ikon berbasis CSS sprite dari atlas (tetap tajam dengan image-rendering: pixelated). */
export function createSpriteIcon(
  sheet: Spritesheet,
  imageUrl: string,
  frameName: string,
  scale = 1,
): HTMLSpanElement {
  const frames = sheet.data.frames as Record<
    string,
    { frame: { x: number; y: number; w: number; h: number } }
  >;
  const def = frames[frameName];
  if (!def) throw new Error(`Frame ikon tidak ada: ${frameName}`);
  const { x, y, w, h } = def.frame;
  const meta = sheet.data.meta as { size: { w: number; h: number } };
  const span = document.createElement('span');
  span.className = 'sprite-icon';
  span.style.width = `${w * scale}px`;
  span.style.height = `${h * scale}px`;
  span.style.backgroundImage = `url(${imageUrl})`;
  span.style.backgroundSize = `${meta.size.w * scale}px ${meta.size.h * scale}px`;
  span.style.backgroundPosition = `-${x * scale}px -${y * scale}px`;
  return span;
}
