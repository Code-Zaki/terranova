import { describe, expect, it } from 'vitest';
import { Inventory } from '../../src/core/inventory/inventory';

const limit = (id: string): number => (id === 'tool' ? 1 : 10);

describe('Inventory', () => {
  it('menumpuk item sampai batas stack lalu membuka slot baru', () => {
    const inv = new Inventory(3, limit);
    expect(inv.add('dirt', 8)).toBe(0);
    expect(inv.add('dirt', 5)).toBe(0);
    expect(inv.slots.map((s) => s?.count)).toEqual([10, 3, undefined]);
    expect(inv.countOf('dirt')).toBe(13);
  });

  it('mengembalikan sisa yang tidak muat dan menolak jumlah tidak valid', () => {
    const inv = new Inventory(2, limit);
    expect(inv.add('dirt', 25)).toBe(5);
    expect(inv.add('tool', 1)).toBe(1);
    expect(() => inv.add('dirt', 0)).toThrow(RangeError);
    expect(() => inv.add('dirt', 1.5)).toThrow(RangeError);
  });

  it('item berbeda memakai slot berbeda', () => {
    const inv = new Inventory(4, limit);
    inv.add('dirt', 3);
    inv.add('stone', 2);
    expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 3 });
    expect(inv.slots[1]).toEqual({ itemId: 'stone', count: 2 });
  });
});
