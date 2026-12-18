import { describe, expect, it } from 'vitest';
import { runStartupChecks, StartupError } from '../../src/boot/startupChecks';
import { DEFAULT_CONFIG, createConfig } from '../../src/config';
import blocks from '../../src/data/definitions/blocks.json';
import items from '../../src/data/definitions/items.json';
import { i18n } from '../../src/i18n';

const rawData = { items, blocks };

describe('runStartupChecks', () => {
  it('lolos dengan config, data, dan terjemahan bawaan', () => {
    const data = runStartupChecks({ config: DEFAULT_CONFIG, rawData, hasTranslation: i18n.hasKey });
    expect(data.blocks.size).toBe(3);
  });

  it('mengumpulkan semua masalah sekaligus', () => {
    try {
      runStartupChecks({
        config: createConfig({ view: { zoomMin: 9 } }),
        rawData: { items: [], blocks: [{ bad: true }] },
        hasTranslation: () => false,
      });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(StartupError);
      expect((error as StartupError).issues.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('melaporkan terjemahan yang hilang', () => {
    expect(() =>
      runStartupChecks({ config: DEFAULT_CONFIG, rawData, hasTranslation: () => false }),
    ).toThrow(/Terjemahan hilang/);
  });
});
