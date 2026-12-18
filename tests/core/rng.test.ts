import { describe, expect, it } from 'vitest';
import { SeededRng } from '../../src/core/sim/rng';

const take = (rng: SeededRng, n: number): number[] =>
  Array.from({ length: n }, () => rng.nextUint32());

describe('SeededRng', () => {
  it('seed yang sama menghasilkan urutan yang sama', () => {
    expect(take(SeededRng.fromSeed('terranova'), 50)).toEqual(
      take(SeededRng.fromSeed('terranova'), 50),
    );
  });

  it('seed berbeda menghasilkan urutan berbeda', () => {
    expect(take(SeededRng.fromSeed('a'), 10)).not.toEqual(take(SeededRng.fromSeed('b'), 10));
    expect(take(SeededRng.fromSeed(1), 10)).not.toEqual(take(SeededRng.fromSeed(2), 10));
  });

  it('state dapat disimpan dan dipulihkan', () => {
    const rng = SeededRng.fromSeed('state');
    take(rng, 7);
    const restored = SeededRng.fromState(rng.getState());
    expect(take(restored, 20)).toEqual(take(rng, 20));
  });

  it('next() berada pada [0, 1) dan rata-ratanya mendekati 0,5', () => {
    const rng = SeededRng.fromSeed('dist');
    let sum = 0;
    for (let i = 0; i < 10000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      sum += v;
    }
    expect(sum / 10000).toBeGreaterThan(0.47);
    expect(sum / 10000).toBeLessThan(0.53);
  });

  it('nextInt dan nextRange menghormati batas', () => {
    const rng = SeededRng.fromSeed('range');
    for (let i = 0; i < 2000; i++) {
      expect(rng.nextInt(6)).toBeLessThan(6);
      const v = rng.nextRange(-3, 3);
      expect(v).toBeGreaterThanOrEqual(-3);
      expect(v).toBeLessThanOrEqual(3);
    }
    expect(() => rng.nextInt(0)).toThrow(RangeError);
    expect(() => rng.nextRange(3, 1)).toThrow(RangeError);
  });

  it('pick memilih elemen dari daftar dan menolak daftar kosong', () => {
    const rng = SeededRng.fromSeed('pick');
    expect(['a', 'b', 'c']).toContain(rng.pick(['a', 'b', 'c']));
    expect(() => rng.pick([])).toThrow(RangeError);
  });

  it('fork deterministik dan independen dari label lain', () => {
    const a = SeededRng.fromSeed('fork').fork('drops');
    const b = SeededRng.fromSeed('fork').fork('drops');
    const c = SeededRng.fromSeed('fork').fork('growth');
    expect(take(a, 5)).toEqual(take(b, 5));
    expect(take(SeededRng.fromSeed('fork').fork('drops'), 5)).not.toEqual(take(c, 5));
  });

  it('urutan terkunci (regresi lintas platform)', () => {
    expect(take(SeededRng.fromSeed('terranova'), 3)).toMatchInlineSnapshot(`
      [
        3592396787,
        1025794183,
        3394124359,
      ]
    `);
  });
});
