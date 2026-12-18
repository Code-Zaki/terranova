import { MAX_TILE_ID } from '../core/world/tileGrid';

/**
 * Tabel ID numerik runtime <-> ID string di data. 0 dicadangkan untuk udara.
 * Save menyimpan tabel ini agar penambahan item tidak merusak save lama.
 */
export class IdTable {
  private readonly toNumeric = new Map<string, number>();
  private readonly toString_ = new Map<number, string>();

  constructor(stringIds: readonly string[]) {
    if (stringIds.length > MAX_TILE_ID) throw new RangeError('Terlalu banyak ID untuk Uint16.');
    stringIds.forEach((id, index) => {
      if (this.toNumeric.has(id)) throw new Error(`ID duplikat: ${id}`);
      this.toNumeric.set(id, index + 1);
      this.toString_.set(index + 1, id);
    });
  }

  static fromRecord(record: Readonly<Record<string, number>>): IdTable {
    const entries = Object.entries(record).sort(([, a], [, b]) => a - b);
    entries.forEach(([, numeric], index) => {
      if (numeric !== index + 1) throw new Error('Tabel ID harus berurutan mulai dari 1.');
    });
    return new IdTable(entries.map(([id]) => id));
  }

  get size(): number {
    return this.toNumeric.size;
  }

  numericId(id: string): number {
    const value = this.toNumeric.get(id);
    if (value === undefined) throw new Error(`ID tidak dikenal: ${id}`);
    return value;
  }

  stringId(numeric: number): string {
    const value = this.toString_.get(numeric);
    if (value === undefined) throw new Error(`ID numerik tidak dikenal: ${numeric}`);
    return value;
  }

  has(id: string): boolean {
    return this.toNumeric.has(id);
  }

  toRecord(): Record<string, number> {
    return Object.fromEntries(this.toNumeric);
  }
}
