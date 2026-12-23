import type { SaveRecord, SaveRepository, SaveSlotMeta } from './saveRepository';

/** Implementasi sementara di memori. Data di-clone agar tidak berbagi referensi dengan pemanggil. */
export class InMemorySaveRepository implements SaveRepository {
  private readonly slots = new Map<string, SaveRecord>();

  load(slotId: string): Promise<SaveRecord | undefined> {
    const record = this.slots.get(slotId);
    return Promise.resolve(record ? structuredClone(record) : undefined);
  }

  save(record: SaveRecord): Promise<void> {
    this.slots.set(record.slotId, structuredClone(record));
    return Promise.resolve();
  }

  delete(slotId: string): Promise<void> {
    this.slots.delete(slotId);
    return Promise.resolve();
  }

  list(): Promise<SaveSlotMeta[]> {
    const metas = [...this.slots.values()]
      .map(({ slotId, schemaVersion, savedAtMs }) => ({ slotId, schemaVersion, savedAtMs }))
      .sort((a, b) => a.slotId.localeCompare(b.slotId));
    return Promise.resolve(metas);
  }
}
