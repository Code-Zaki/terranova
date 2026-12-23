export type Solidity = 'solid' | 'oneway' | 'none';

/** Informasi blok yang dibutuhkan simulasi, diindeks menurut ID numerik tile. */
export interface BlockInfo {
  readonly itemId: string;
  readonly solidity: Solidity;
  /** Jumlah Punch untuk menghancurkan blok. */
  readonly hitsToBreak: number;
  /** Item yang jatuh saat blok hancur. */
  readonly dropItemId: string;
}

export class BlockTable {
  constructor(private readonly byId: ReadonlyMap<number, BlockInfo>) {}

  get(tileId: number): BlockInfo | undefined {
    return this.byId.get(tileId);
  }

  /** Udara dan ID tak dikenal dianggap tidak padat. */
  solidity(tileId: number): Solidity {
    return this.byId.get(tileId)?.solidity ?? 'none';
  }
}
