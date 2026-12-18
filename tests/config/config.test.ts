import { describe, expect, it } from 'vitest';
import {
  CONFIG,
  ConfigError,
  DEFAULT_CONFIG,
  assertValidConfig,
  createConfig,
  validateConfig,
} from '../../src/config';

describe('config', () => {
  it('config bawaan valid dan sesuai keputusan v0.4', () => {
    expect(validateConfig(DEFAULT_CONFIG)).toEqual([]);
    expect(CONFIG.tileSize).toBe(32);
    expect(CONFIG.world.initial).toEqual({ width: 100, height: 60 });
    expect(CONFIG.world.max).toEqual({ width: 300, height: 180 });
    expect(CONFIG.world.expansionSizes).toEqual({ small: 20, medium: 40, large: 60 });
    expect(CONFIG.view).toEqual({ refRows: 20, minTilePx: 12, zoomMin: 0.5, zoomMax: 2 });
    expect(CONFIG.character).toEqual({ spriteWidth: 32, spriteHeight: 48 });
  });

  it('config dibekukan (immutable)', () => {
    expect(Object.isFrozen(CONFIG)).toBe(true);
    expect(Object.isFrozen(CONFIG.world.initial)).toBe(true);
  });

  it('menolak ukuran dunia yang bukan kelipatan chunk', () => {
    const cfg = createConfig({ world: { initial: { width: 110, height: 60 } } });
    expect(validateConfig(cfg).join(' ')).toContain('kelipatan chunkSize');
  });

  it('menolak ukuran awal yang melebihi maksimum', () => {
    const cfg = createConfig({ world: { initial: { width: 320, height: 60 } } });
    expect(validateConfig(cfg).join(' ')).toContain('world.initial tidak boleh melebihi');
  });

  it('menolak ekspansi yang bukan kelipatan chunk', () => {
    const cfg = createConfig({ world: { expansionSizes: { small: 25 } } });
    expect(validateConfig(cfg).join(' ')).toContain('expansionSizes.small');
  });

  it.each([
    ['zoomMin nol', { view: { zoomMin: 0 } }],
    ['zoomMin negatif', { view: { zoomMin: -1 } }],
    ['zoomMin sama dengan zoomMax', { view: { zoomMin: 2 } }],
    ['zoomMin lebih besar dari zoomMax', { view: { zoomMin: 3 } }],
  ])('menolak zoom tidak valid: %s', (_name, override) => {
    expect(validateConfig(createConfig(override)).length).toBeGreaterThan(0);
  });

  it.each([
    ['refRows nol', { view: { refRows: 0 } }],
    ['minTilePx negatif', { view: { minTilePx: -12 } }],
  ])('menolak %s', (_name, override) => {
    expect(validateConfig(createConfig(override)).length).toBeGreaterThan(0);
  });

  it('menolak parameter simulasi tidak valid', () => {
    expect(validateConfig(createConfig({ sim: { stepHz: 0 } })).length).toBeGreaterThan(0);
    expect(validateConfig(createConfig({ sim: { maxStepsPerFrame: 0 } })).length).toBeGreaterThan(
      0,
    );
  });

  it('assertValidConfig melempar ConfigError berisi semua masalah', () => {
    const cfg = createConfig({ view: { zoomMin: 5 }, sim: { stepHz: 0 } });
    try {
      assertValidConfig(cfg);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as ConfigError).issues.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('nilai zoom dapat diubah lewat config tanpa mengubah kode', () => {
    const cfg = createConfig({ view: { zoomMin: 0.25, zoomMax: 4 } });
    expect(validateConfig(cfg)).toEqual([]);
    expect(cfg.view.zoomMin).toBe(0.25);
    expect(cfg.view.zoomMax).toBe(4);
  });
});
