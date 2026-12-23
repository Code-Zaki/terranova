import type { AtlasResult } from './atlas';
import type { Palette } from './palette';

export function paletteMarkdown(palette: Palette): string {
  const row = (e: Palette['entries'][number]): string =>
    `| ${e.number} | \`${e.key}\` | \`${e.hex}\` | ${e.role} |`;
  return [
    '# Palet warna Terranova (v' + palette.version + ')',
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

export function spritesMarkdown(atlases: readonly { name: string; atlas: AtlasResult }[]): string {
  const lines = [
    '# Dokumentasi frame sprite',
    '',
    '> Dihasilkan otomatis oleh `npm run assets`. Jangan diedit manual.',
    '',
    'Setiap atlas memiliki padding/ekstrusi tepi 1 px. Lapisan karakter digambar berurutan: body, shoes, pants, shirt, face, hair, arm_skin, arm_sleeve.',
    '',
  ];
  for (const { name, atlas } of atlases) {
    lines.push(
      `## ${name}.png (${atlas.width}x${atlas.height}, ${atlas.frames.length} frame)`,
      '',
      '| Frame | x | y | lebar | tinggi |',
      '| ----- | - | - | ----- | ------ |',
      ...atlas.frames.map((f) => `| \`${f.name}\` | ${f.x} | ${f.y} | ${f.w} | ${f.h} |`),
      '',
    );
  }
  return lines.join('\n');
}
