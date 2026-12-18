import { describe, expect, it } from 'vitest';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  InMemorySaveRepository,
  type SaveRecord,
} from '../../src/persistence';

const record = (slotId: string, payload: unknown): SaveRecord => ({
  slotId,
  schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
  savedAtMs: 1000,
  payload,
});

describe('InMemorySaveRepository', () => {
  it('menyimpan, memuat, mendaftar, dan menghapus slot', async () => {
    const repo = new InMemorySaveRepository();
    expect(await repo.load('a')).toBeUndefined();
    await repo.save(record('b', { v: 1 }));
    await repo.save(record('a', { v: 2 }));
    expect((await repo.load('a'))?.payload).toEqual({ v: 2 });
    expect((await repo.list()).map((m) => m.slotId)).toEqual(['a', 'b']);
    await repo.delete('a');
    expect(await repo.load('a')).toBeUndefined();
  });

  it('tidak berbagi referensi dengan pemanggil (isolasi data)', async () => {
    const repo = new InMemorySaveRepository();
    const payload = { tiles: [1, 2, 3] };
    await repo.save(record('slot', payload));
    payload.tiles.push(4);
    const loaded = await repo.load('slot');
    expect(loaded?.payload).toEqual({ tiles: [1, 2, 3] });
    (loaded?.payload as { tiles: number[] }).tiles.push(99);
    expect((await repo.load('slot'))?.payload).toEqual({ tiles: [1, 2, 3] });
  });

  it('menimpa slot dengan ID yang sama', async () => {
    const repo = new InMemorySaveRepository();
    await repo.save(record('s', 1));
    await repo.save(record('s', 2));
    expect(await repo.list()).toHaveLength(1);
    expect((await repo.load('s'))?.payload).toBe(2);
  });
});
