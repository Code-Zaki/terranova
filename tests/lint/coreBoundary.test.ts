import { resolve } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({ cwd: resolve(__dirname, '../..') });

async function ruleIds(code: string, file: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: resolve(__dirname, '../..', file) });
  return (result?.messages ?? []).map((m) => m.ruleId ?? 'parse-error');
}

describe('batas src/core (lint)', () => {
  it('menolak impor PixiJS dari core', async () => {
    expect(
      await ruleIds(
        "import { Sprite } from 'pixi.js';\nexport const s = Sprite;\n",
        'src/core/x.ts',
      ),
    ).toContain('no-restricted-imports');
  });

  it('menolak impor lapisan render/ui/platform dari core', async () => {
    for (const path of ['../render/colors', '../ui/debugOverlay', '../platform/systemClock']) {
      expect(await ruleIds(`import '${path}';\n`, 'src/core/x.ts')).toContain(
        'no-restricted-imports',
      );
    }
  });

  it('menolak akses DOM dari core', async () => {
    expect(await ruleIds('export const w = window.innerWidth;\n', 'src/core/x.ts')).toContain(
      'no-restricted-globals',
    );
    expect(await ruleIds('export const d = document.body;\n', 'src/core/x.ts')).toContain(
      'no-restricted-globals',
    );
  });

  it('menolak sumber acak/waktu global dari core', async () => {
    expect(await ruleIds('export const r = Math.random();\n', 'src/core/x.ts')).toContain(
      'no-restricted-properties',
    );
    expect(await ruleIds('export const n = Date.now();\n', 'src/core/x.ts')).toContain(
      'no-restricted-properties',
    );
    expect(await ruleIds('export const d = new Date();\n', 'src/core/x.ts')).toContain(
      'no-restricted-syntax',
    );
  });

  it('kode murni di core lolos lint', async () => {
    expect(
      await ruleIds(
        'export const add = (a: number, b: number): number => a + b;\n',
        'src/core/x.ts',
      ),
    ).toEqual([]);
  });

  it('aturan hanya berlaku di core: lapisan render boleh memakai PixiJS dan DOM', async () => {
    const ids = await ruleIds(
      "import { Sprite } from 'pixi.js';\nexport const s = Sprite;\nexport const w = window.innerWidth;\n",
      'src/render/x.ts',
    );
    expect(ids).toEqual([]);
  });
});
