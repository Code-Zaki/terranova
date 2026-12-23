import { describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/core/sim/clock';

describe('ManualClock', () => {
  it('maju sesuai perintah dan menolak mundur', () => {
    const clock = new ManualClock(1000);
    clock.advance(250);
    expect(clock.nowMs()).toBe(1250);
    expect(() => clock.advance(-1)).toThrow(RangeError);
    clock.set(5);
    expect(clock.nowMs()).toBe(5);
  });
});
