export interface Slot {
  itemId: string;
  count: number;
}

export type StackLimit = (itemId: string) => number;

/** Inventory minimal berbasis slot dan stack. UI penuh dan operasi lanjutan menyusul di Phase 3. */
export class Inventory {
  readonly slots: (Slot | null)[];
  selected = 0;

  constructor(
    slotCount: number,
    private readonly stackLimit: StackLimit,
  ) {
    this.slots = new Array<Slot | null>(slotCount).fill(null);
  }

  /** Menambah item; mengembalikan jumlah yang tidak muat. */
  add(itemId: string, count: number): number {
    if (!Number.isInteger(count) || count <= 0) throw new RangeError('count harus bulat > 0.');
    const limit = this.stackLimit(itemId);
    let left = count;
    for (const slot of this.slots) {
      if (left === 0) break;
      if (slot && slot.itemId === itemId && slot.count < limit) {
        const moved = Math.min(limit - slot.count, left);
        slot.count += moved;
        left -= moved;
      }
    }
    for (let i = 0; i < this.slots.length && left > 0; i++) {
      if (this.slots[i] === null) {
        const moved = Math.min(limit, left);
        this.slots[i] = { itemId, count: moved };
        left -= moved;
      }
    }
    return left;
  }

  countOf(itemId: string): number {
    return this.slots.reduce((sum, s) => sum + (s && s.itemId === itemId ? s.count : 0), 0);
  }
}
