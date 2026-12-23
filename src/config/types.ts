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
  /** Fisika dan gerak pemain (satuan piksel dunia dan detik). */
  readonly player: {
    readonly hitboxWidth: number;
    readonly hitboxHeight: number;
    /** Kecepatan maksimum (berlari). */
    readonly runSpeed: number;
    /** Kecepatan minimum agar dianggap berjalan (di bawahnya idle). */
    readonly walkThreshold: number;
    /** Kecepatan saat status berlari menyala. */
    readonly runThreshold: number;
    /** Selisih ambang turun dari runThreshold (histeresis). */
    readonly runHysteresis: number;
    readonly accel: number;
    readonly friction: number;
    readonly airControl: number;
    readonly gravity: number;
    readonly maxFallSpeed: number;
    readonly jumpSpeed: number;
    /** Pengali kecepatan naik saat tombol lompat dilepas di udara (lompat variabel). */
    readonly jumpCut: number;
  };
  readonly interaction: {
    /** Jangkauan horizontal dalam tile dari tile jangkar (kiri dan kanan). */
    readonly rangeX: number;
    /** Jangkauan vertikal dalam tile dari tile jangkar (atas dan bawah). */
    readonly rangeY: number;
  };
  readonly punch: {
    /** Durasi tiap frame animasi: antisipasi, ekstensi, benturan, pemulihan (ms). */
    readonly frameMs: readonly number[];
    /** Indeks frame tempat damage diterapkan. */
    readonly impactFrame: number;
  };
  readonly drops: {
    readonly pickupDelayMs: number;
    readonly pickupRadius: number;
    readonly popSpeed: number;
  };
  readonly inventory: {
    readonly slotCount: number;
  };
}

export type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
