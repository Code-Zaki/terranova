/** Versi skema save saat ini. Migrasi ditambahkan di Phase 10. */
export const CURRENT_SAVE_SCHEMA_VERSION = 1;

export interface SaveRecord {
  readonly slotId: string;
  readonly schemaVersion: number;
  readonly savedAtMs: number;
  /** Harus dapat diserialisasi (JSON/structured clone). */
  readonly payload: unknown;
}

export interface SaveSlotMeta {
  readonly slotId: string;
  readonly schemaVersion: number;
  readonly savedAtMs: number;
}

/** Antarmuka penyimpanan. Implementasi IndexedDB menyusul di Phase 2B; remote di Phase 11. */
export interface SaveRepository {
  load(slotId: string): Promise<SaveRecord | undefined>;
  save(record: SaveRecord): Promise<void>;
  delete(slotId: string): Promise<void>;
  list(): Promise<SaveSlotMeta[]>;
}
