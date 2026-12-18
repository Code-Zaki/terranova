/** Hash string menjadi aliran bilangan 32-bit (xmur3). */
function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

export type RngState = readonly [number, number, number, number];

/**
 * RNG ber-seed (sfc32). Deterministik lintas platform dan state-nya bisa
 * disimpan, sehingga drop dan hasil panen dapat direproduksi dan divalidasi server.
 */
export class SeededRng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  private constructor(state: RngState) {
    [this.a, this.b, this.c, this.d] = state;
  }

  static fromSeed(seed: number | string): SeededRng {
    const hash = xmur3(String(seed));
    const rng = new SeededRng([hash(), hash(), hash(), hash()]);
    for (let i = 0; i < 15; i++) rng.nextUint32();
    return rng;
  }

  static fromState(state: RngState): SeededRng {
    return new SeededRng(state);
  }

  getState(): RngState {
    return [this.a >>> 0, this.b >>> 0, this.c >>> 0, this.d >>> 0];
  }

  nextUint32(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Bilangan pecahan pada [0, 1). */
  next(): number {
    return this.nextUint32() / 4294967296;
  }

  /** Bilangan bulat pada [0, maxExclusive). */
  nextInt(maxExclusive: number): number {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError('nextInt membutuhkan bilangan bulat > 0.');
    }
    return Math.floor(this.next() * maxExclusive);
  }

  /** Bilangan bulat pada [min, max] (inklusif). */
  nextRange(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError('nextRange membutuhkan bilangan bulat dengan max >= min.');
    }
    return min + this.nextInt(max - min + 1);
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('pick membutuhkan daftar tidak kosong.');
    return items[this.nextInt(items.length)] as T;
  }

  /** Aliran independen yang deterministik, diturunkan dari state saat ini dan label. */
  fork(label: string): SeededRng {
    return SeededRng.fromSeed(`${this.nextUint32()}:${label}`);
  }
}
