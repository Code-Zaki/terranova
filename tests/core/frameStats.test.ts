import { describe, expect, it } from 'vitest';
import { FrameStats } from '../../src/core/perf/frameStats';

describe('FrameStats', () => {
  it('menghitung rata-rata, FPS, p95, dan maksimum', () => {
    const stats = new FrameStats(100);
    for (let i = 1; i <= 100; i++) stats.record(i);
    expect(stats.count).toBe(100);
    expect(stats.averageMs).toBeCloseTo(50.5, 5);
    expect(stats.p95Ms).toBe(95);
    expect(stats.maxMs).toBe(100);
    expect(stats.fps).toBeCloseTo(1000 / 50.5, 5);
  });

  it('ring buffer menimpa sampel tertua', () => {
    const stats = new FrameStats(3);
    [10, 10, 10, 40, 40, 40].forEach((v) => stats.record(v));
    expect(stats.count).toBe(3);
    expect(stats.averageMs).toBe(40);
  });

  it('abaikan nilai tidak valid dan aman saat kosong', () => {
    const stats = new FrameStats();
    stats.record(Number.NaN);
    stats.record(-5);
    expect(stats.count).toBe(0);
    expect(stats.fps).toBe(0);
    expect(stats.p95Ms).toBe(0);
  });
});
