import blocksJson from './definitions/blocks.json';
import itemsJson from './definitions/items.json';
import { BlockTable, type BlockInfo } from '../core/world/blockTable';
import { autotileFrameNames } from './atlasNames';
import { IdTable } from './idTable';
import {
  type BlockDefinition,
  type ItemDefinition,
  type RawGameData,
  rawGameDataSchema,
} from './schema';

export class DataValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Data game tidak valid:\n- ${issues.join('\n- ')}`);
    this.name = 'DataValidationError';
    this.issues = issues;
  }
}

export interface GameData {
  readonly items: ReadonlyMap<string, ItemDefinition>;
  readonly blocks: ReadonlyMap<string, BlockDefinition>;
  /** Tabel ID numerik untuk blok, mengikuti urutan di blocks.json. */
  readonly blockIds: IdTable;
  /** Informasi blok untuk simulasi, diindeks menurut ID numerik. */
  readonly blockTable: BlockTable;
}

/** Memvalidasi skema dan referensi silang; melempar DataValidationError (fail-fast). */
export function parseGameData(raw: unknown): GameData {
  const parsed = rawGameDataSchema.safeParse(raw);
  if (!parsed.success) {
    throw new DataValidationError(
      parsed.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`),
    );
  }
  return buildGameData(parsed.data);
}

function buildGameData(data: RawGameData): GameData {
  const issues: string[] = [];
  const items = new Map<string, ItemDefinition>();
  for (const item of data.items) {
    if (items.has(item.id)) issues.push(`Item duplikat: ${item.id}`);
    items.set(item.id, item);
  }

  const blocks = new Map<string, BlockDefinition>();
  for (const block of data.blocks) {
    if (blocks.has(block.itemId)) issues.push(`Blok duplikat: ${block.itemId}`);
    blocks.set(block.itemId, block);
    const item = items.get(block.itemId);
    if (!item) {
      issues.push(`Blok '${block.itemId}' tidak terhubung ke Item Database.`);
    } else if (item.category !== 'block') {
      issues.push(`Item '${block.itemId}' punya blok tetapi kategorinya '${item.category}'.`);
    }
  }
  for (const item of items.values()) {
    if (item.category === 'block' && !blocks.has(item.id)) {
      issues.push(`Item blok '${item.id}' tidak punya definisi blok.`);
    }
  }
  if (issues.length > 0) throw new DataValidationError(issues);

  for (const block of blocks.values()) {
    if (block.drop && !items.has(block.drop)) {
      issues.push(`Drop '${block.drop}' (blok ${block.itemId}) tidak ada di Item Database.`);
    }
  }
  if (issues.length > 0) throw new DataValidationError(issues);

  const blockIds = new IdTable([...blocks.keys()]);
  const infos = new Map<number, BlockInfo>();
  for (const block of blocks.values()) {
    infos.set(blockIds.numericId(block.itemId), {
      itemId: block.itemId,
      solidity: block.solidity,
      hitsToBreak: block.hitsToBreak,
      dropItemId: block.drop ?? block.itemId,
    });
  }
  return { items, blocks, blockIds, blockTable: new BlockTable(infos) };
}

export function loadGameData(): GameData {
  return parseGameData({ items: itemsJson, blocks: blocksJson });
}

/** Mengembalikan masalah untuk sprite yang tidak ada pada atlas. */
export function validateSpriteRefs(data: GameData, frames: ReadonlySet<string>): string[] {
  const issues: string[] = [];
  for (const block of data.blocks.values()) {
    const required = block.autotile === 'edge4' ? autotileFrameNames(block.sprite) : [block.sprite];
    for (const name of required) {
      if (!frames.has(name))
        issues.push(`Frame '${name}' (blok ${block.itemId}) tidak ada di atlas.`);
    }
  }
  return issues;
}

/** Mengembalikan masalah untuk kunci terjemahan yang hilang. */
export function validateTranslationKeys(
  data: GameData,
  hasKey: (key: string) => boolean,
): string[] {
  const issues: string[] = [];
  for (const item of data.items.values()) {
    if (!hasKey(item.nameKey)) issues.push(`Terjemahan hilang: ${item.nameKey}`);
  }
  return issues;
}
