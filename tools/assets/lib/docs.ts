import type { AtlasResult } from './atlas';
import type { Palette } from './palette';

export function paletteMarkdown(palette: Palette): string {
  const row = (e: Palette['entries'][number]): string =>
    `| ${e.number} | \`${e.key}\` | \`${e.hex}\` | ${e.role} |`;
  return [
    '# Palet warna Terranova (draf v' + palette.version + ')',
    '',
    '> File ini dihasilkan otomatis oleh `npm run assets` dari `tools/assets/palette.json`. Jangan diedit manual.',
    '',
    'Nomor pada tabel sama dengan nomor pada `public/assets/palette-swatch.png`.',
    '',
    `## Palet dasar (${palette.base.length} warna)`,
    '',
    '| No | Kunci | Hex | Peran |',
    '| -- | ----- | --- | ----- |',
    ...palette.base.map(row),
    '',
    `## Ramp kustomisasi karakter (${palette.custom.length} warna)`,
    '',
    'Dipakai untuk palette swap (bukan tint multiply) agar warna karakter tetap tegas.',
    '',
    '| No | Kunci | Hex | Peran |',
    '| -- | ----- | --- | ----- |',
    ...palette.custom.map(row),
    '',
  ].join('\n');
}

export function spritesMarkdown(atlas: AtlasResult): string {
  return [
    '# Dokumentasi frame sprite',
    '',
    '> Dihasilkan otomatis oleh `npm run assets`. Jangan diedit manual.',
    '',
    `Atlas: \`public/assets/atlas.png\` (${atlas.width}x${atlas.height}), padding/ekstrusi tepi ${atlas.padding} px.`,
    '',
    '| Frame | x | y | lebar | tinggi |',
    '| ----- | - | - | ----- | ------ |',
    ...atlas.frames.map((f) => `| \`${f.name}\` | ${f.x} | ${f.y} | ${f.w} | ${f.h} |`),
    '',
    'Lapisan karakter digambar berurutan: body, shoes, pants, shirt, face, hair.',
    '',
  ].join('\n');
}
