import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, createConfig } from '../../src/config';
import { computePunchTiming, punchFrameIndex } from '../../src/core/interaction/punchTiming';

describe('waktu Punch', () => {
  it('280 ms = 17 langkah pada 60 Hz; benturan pada langkah 9 (sekitar 150 ms)', () => {
    const timing = computePunchTiming(DEFAULT_CONFIG);
    expect(DEFAULT_CONFIG.punch.frameMs.reduce((a, b) => a + b, 0)).toBe(280);
    expect(timing.frameSteps).toEqual([6, 3, 3, 5]);
    expect(timing.totalSteps).toBe(17);
    expect(timing.impactStep).toBe(9);
  });

  it('indeks frame animasi mengikuti langkah: antisipasi, ekstensi, benturan, pemulihan', () => {
    const timing = computePunchTiming(DEFAULT_CONFIG);
    const frames = Array.from({ length: 17 }, (_, i) => punchFrameIndex(timing, i));
    expect(frames).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3]);
    expect(punchFrameIndex(timing, 99)).toBe(3);
  });

  it('durasi dapat diubah lewat config', () => {
    const timing = computePunchTiming(createConfig({ punch: { frameMs: [200, 100, 100, 160] } }));
    expect(timing.totalSteps).toBe(34);
    expect(timing.impactStep).toBe(18);
  });
});
