import { describe, expect, it } from 'vitest';
import { computeSceneScale, snapToDevicePixel } from '../../src/render/sceneScale';

describe('computeSceneScale', () => {
  it('mode pecahan pas memenuhi viewport', () => {
    expect(computeSceneScale(960, 640, 192, 128, 'fractional')).toBeCloseTo(5);
    expect(computeSceneScale(800, 360, 192, 128, 'fractional')).toBeCloseTo(360 / 128);
  });

  it('mode bulat membulatkan ke bawah dengan minimum 1', () => {
    expect(computeSceneScale(800, 360, 192, 128, 'integer')).toBe(2);
    expect(computeSceneScale(100, 50, 192, 128, 'integer')).toBe(1);
  });

  it('aman untuk viewport tidak valid', () => {
    expect(computeSceneScale(0, 0, 192, 128, 'fractional')).toBe(1);
  });

  it('snapToDevicePixel membulatkan ke piksel perangkat', () => {
    expect(snapToDevicePixel(10.3, 1)).toBe(10);
    expect(snapToDevicePixel(10.3, 2)).toBe(10.5);
    expect(snapToDevicePixel(10.3, 3)).toBeCloseTo(10.3333, 3);
  });
});
