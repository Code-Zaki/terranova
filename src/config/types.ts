export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface GameConfig {
  /** Ukuran satu tile dalam piksel dunia. */
  readonly tileSize: number;
  /** Sisi satu chunk dalam tile (unit render dan penyimpanan). */
  readonly chunkSize: number;
  readonly world: {
    readonly initial: Size;
    readonly max: Size;
    /**
     * Sisi ekspansi (Small/Medium/Large) dalam tile. Geometri ekspansi
     * (strip, tambalan, dst.) diputuskan di Phase 2 dan belum dipakai di sini.
     */
    readonly expansionSizes: {
      readonly small: number;
      readonly medium: number;
      readonly large: number;
    };
  };
  readonly view: {
    /** Jumlah baris tile yang terlihat pada zoom 1x. */
    readonly refRows: number;
    /** Ukuran tile minimum di layar (px CSS) yang membatasi zoom keluar. */
    readonly minTilePx: number;
    readonly zoomMin: number;
    readonly zoomMax: number;
  };
  readonly character: {
    readonly spriteWidth: number;
    readonly spriteHeight: number;
  };
  readonly sim: {
    readonly stepHz: number;
    readonly maxStepsPerFrame: number;
  };
}

export type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
