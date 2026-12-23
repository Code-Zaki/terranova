import pngjs from 'pngjs';

const { PNG } = pngjs;

export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const png = new PNG({ width, height });
  png.data = Buffer.from(rgba);
  return PNG.sync.write(png);
}

export function decodePng(buffer: Buffer): { width: number; height: number; rgba: Uint8Array } {
  const png = PNG.sync.read(buffer);
  return { width: png.width, height: png.height, rgba: new Uint8Array(png.data) };
}
