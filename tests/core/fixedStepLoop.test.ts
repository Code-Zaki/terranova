import { describe, expect, it } from 'vitest';
import { FixedStepLoop } from '../../src/core/sim/fixedStepLoop';

const make = (maxSteps = 5) => {
  const steps: number[] = [];
  const loop = new FixedStepLoop({ stepHz: 60, maxStepsPerFrame: maxSteps }, (i) => steps.push(i));
  return { loop, steps };
};

describe('FixedStepLoop', () => {
  it('menjalankan jumlah langkah sesuai waktu yang berlalu', () => {
    const { loop, steps } = make();
    const result = loop.advance(1000 / 60);
    expect(result.steps).toBe(1);
    expect(steps).toEqual([0]);
    expect(loop.advance(1000 / 30).steps).toBe(2);
    expect(loop.stepCount).toBe(3);
  });

  it('mengakumulasi sisa waktu dan menghasilkan alpha interpolasi', () => {
    const { loop } = make();
    const r1 = loop.advance(8);
    expect(r1.steps).toBe(0);
    expect(r1.alpha).toBeCloseTo(8 / (1000 / 60), 5);
    const r2 = loop.advance(10);
    expect(r2.steps).toBe(1);
  });

  it('membatasi langkah per frame dan membuang kelebihan agar tidak menumpuk', () => {
    const { loop, steps } = make(3);
    const result = loop.advance(200);
    expect(result.steps).toBe(3);
    expect(steps).toHaveLength(3);
    expect(result.droppedMs).toBeGreaterThan(0);
    expect(loop.advance(0).steps).toBe(0);
  });

  it('membatasi delta frame yang sangat besar (tab di latar belakang)', () => {
    const { loop } = make(100);
    const result = loop.advance(10_000);
    expect(result.steps).toBeLessThanOrEqual(15);
    expect(result.droppedMs).toBeGreaterThanOrEqual(9750);
  });

  it('menolak delta tidak valid dan konfigurasi tidak valid', () => {
    const { loop } = make();
    expect(() => loop.advance(-1)).toThrow(RangeError);
    expect(() => loop.advance(Number.NaN)).toThrow(RangeError);
    expect(() => new FixedStepLoop({ stepHz: 0, maxStepsPerFrame: 1 }, () => undefined)).toThrow();
    expect(() => new FixedStepLoop({ stepHz: 60, maxStepsPerFrame: 0 }, () => undefined)).toThrow();
  });

  it('reset mengosongkan akumulator dan penghitung', () => {
    const { loop } = make();
    loop.advance(30);
    loop.reset();
    expect(loop.stepCount).toBe(0);
    expect(loop.advance(1).steps).toBe(0);
  });
});
