import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DataValidationError,
  IdTable,
  loadGameData,
  parseGameData,
  validateSpriteRefs,
  validateTranslationKeys,
} from '../../src/data';

const valid = {
  items: [{ id: 'basic_dirt', nameKey: 'item.basic_dirt.name', category: 'block', stackMax: 200 }],
  blocks: [
    {
      itemId: 'basic_dirt',
      layer: 'foreground',
      solidity: 'solid',
      sprite: 'tiles/dirt',
      autotile: 'edge4',
      hitsToBreak: 3,
    },
  ],
};
const clone = () =>
  structuredClone(valid) as { items: Record<string, unknown>[]; blocks: Record<string, unknown>[] };

describe('data game', () => {
  it('data bawaan valid dan blok terhubung ke Item Database', () => {
    const data = loadGameData();
    expect(data.items.size).toBe(3);
    expect(data.blocks.size).toBe(3);
    for (const id of data.blocks.keys()) expect(data.items.has(id)).toBe(true);
  });

  it('menolak item tanpa field wajib', () => {
    const raw = clone();
    delete raw.items[0]?.['nameKey'];
    expect(() => parseGameData(raw)).toThrow(DataValidationError);
    const raw2 = clone();
    delete raw2.items[0]?.['stackMax'];
    expect(() => parseGameData(raw2)).toThrow(DataValidationError);
  });

  it('menolak field tak dikenal, id tidak valid, dan nilai di luar rentang', () => {
    const extra = clone();
    (extra.items[0] as Record<string, unknown>)['rarity'] = 'langka';
    expect(() => parseGameData(extra)).toThrow(DataValidationError);

    const badId = clone();
    (badId.items[0] as Record<string, unknown>)['id'] = 'Basic Dirt';
    expect(() => parseGameData(badId)).toThrow(DataValidationError);

    const badStack = clone();
    (badStack.items[0] as Record<string, unknown>)['stackMax'] = 0;
    expect(() => parseGameData(badStack)).toThrow(DataValidationError);
  });

  it('menolak blok yang tidak terhubung ke item dan item blok tanpa definisi', () => {
    const orphan = clone();
    (orphan.blocks[0] as Record<string, unknown>)['itemId'] = 'hantu';
    expect(() => parseGameData(orphan)).toThrow(/tidak terhubung ke Item Database/);

    const missing = clone();
    missing.blocks = [];
    expect(() => parseGameData(missing)).toThrow(/tidak punya definisi blok/);
  });

  it('menolak ID duplikat', () => {
    const dup = clone();
    dup.items.push({ ...dup.items[0] });
    expect(() => parseGameData(dup)).toThrow(/duplikat/);
  });

  it('validateSpriteRefs dan validateTranslationKeys melaporkan referensi yang hilang', () => {
    const data = loadGameData();
    expect(validateSpriteRefs(data, new Set(['tiles/dirt/m0v0'])).length).toBeGreaterThan(0);
    expect(validateTranslationKeys(data, () => false)).toHaveLength(3);
  });

  it('blok punya hitsToBreak dan tabel blok untuk simulasi', () => {
    const data = loadGameData();
    const dirt = data.blockTable.get(data.blockIds.numericId('basic_dirt'));
    const stone = data.blockTable.get(data.blockIds.numericId('basic_stone'));
    expect(dirt?.hitsToBreak).toBe(3);
    expect(stone?.hitsToBreak).toBe(6);
    expect(dirt?.dropItemId).toBe('basic_dirt');
    expect(data.blockTable.solidity(0)).toBe('none');
  });

  it('menolak drop yang tidak ada di Item Database dan hitsToBreak tidak valid', () => {
    const badDrop = clone();
    (badDrop.blocks[0] as Record<string, unknown>)['drop'] = 'hantu';
    expect(() => parseGameData(badDrop)).toThrow(/Drop/);
    const badHits = clone();
    (badHits.blocks[0] as Record<string, unknown>)['hitsToBreak'] = 0;
    expect(() => parseGameData(badHits)).toThrow(DataValidationError);
  });

  it('seluruh sprite blok ada di atlas hasil generator', () => {
    const atlas = JSON.parse(readFileSync('public/assets/terrain.json', 'utf8')) as {
      frames: Record<string, unknown>;
    };
    expect(validateSpriteRefs(loadGameData(), new Set(Object.keys(atlas.frames)))).toEqual([]);
  });
});

describe('IdTable', () => {
  it('memberi ID numerik mulai 1 (0 untuk udara) dan bisa dipulihkan dari rekaman save', () => {
    const table = new IdTable(['a', 'b', 'c']);
    expect(table.numericId('a')).toBe(1);
    expect(table.stringId(3)).toBe('c');
    expect(IdTable.fromRecord(table.toRecord()).numericId('b')).toBe(2);
    expect(() => table.numericId('x')).toThrow();
    expect(() => table.stringId(0)).toThrow();
    expect(() => new IdTable(['a', 'a'])).toThrow(/duplikat/);
  });
});
