import { z } from 'zod';

export const ID_PATTERN = /^[a-z][a-z0-9_]*$/;

export const ITEM_CATEGORIES = [
  'block',
  'seed',
  'tool',
  'consumable',
  'clothing',
  'special',
] as const;

export const itemSchema = z
  .object({
    id: z.string().regex(ID_PATTERN, 'id harus huruf kecil, angka, atau underscore'),
    nameKey: z.string().min(1),
    category: z.enum(ITEM_CATEGORIES),
    stackMax: z.number().int().min(1).max(9999),
  })
  .strict();

export const blockSchema = z
  .object({
    itemId: z.string().regex(ID_PATTERN),
    layer: z.enum(['foreground', 'background']),
    solidity: z.enum(['solid', 'oneway', 'none']),
    /** Nama dasar frame pada atlas aset (mis. tiles/dirt). */
    sprite: z.string().min(1),
    /** 'edge4' = frame dipilih menurut 4 tetangga (autotile); 'none' = satu frame. */
    autotile: z.enum(['edge4', 'none']),
    /** Jumlah Punch untuk menghancurkan blok (nilai awal; mining dibahas kemudian). */
    hitsToBreak: z.number().int().min(1).max(99),
    /** Item yang jatuh saat hancur; bawaan: item blok itu sendiri. */
    drop: z.string().regex(ID_PATTERN).optional(),
  })
  .strict();

export const rawGameDataSchema = z
  .object({
    items: z.array(itemSchema),
    blocks: z.array(blockSchema),
  })
  .strict();

export type ItemDefinition = z.infer<typeof itemSchema>;
export type BlockDefinition = z.infer<typeof blockSchema>;
export type RawGameData = z.infer<typeof rawGameDataSchema>;
