import { readFileSync } from 'node:fs';

export interface PaletteEntry {
  readonly key: string;
  readonly hex: string;
  readonly role: string;
  readonly group?: string;
  readonly section: 'base' | 'custom';
  /** Nomor tampil (mulai 1) pada lembar swatch dan dokumentasi. */
  readonly number: number;
  readonly rgba: readonly [number, number, number, number];
}

interface RawEntry {
  key: string;
  hex: string;
  role: string;
  group?: string;
}

interface RawPalette {
  version: number;
  base: RawEntry[];
  custom: RawEntry[];
}

const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
const HEX_PATTERN = /^#[0-9a-f]{6}$/;

/** Sumber tunggal warna. Generator hanya boleh memakai warna dari palet ini. */
export class Palette {
  readonly entries: readonly PaletteEntry[];
  private readonly byKey = new Map<string, PaletteEntry>();

  constructor(
    readonly version: number,
    raw: { base: readonly RawEntry[]; custom: readonly RawEntry[] },
  ) {
    const entries: PaletteEntry[] = [];
    const seenHex = new Set<string>();
    const add = (list: readonly RawEntry[], section: 'base' | 'custom'): void => {
      for (const item of list) {
        if (!KEY_PATTERN.test(item.key)) throw new Error(`Kunci palet tidak valid: ${item.key}`);
        if (!HEX_PATTERN.test(item.hex)) throw new Error(`Hex palet tidak valid: ${item.hex}`);
        if (this.byKey.has(item.key)) throw new Error(`Kunci palet duplikat: ${item.key}`);
        if (seenHex.has(item.hex)) throw new Error(`Warna palet duplikat: ${item.hex}`);
        seenHex.add(item.hex);
        const value = parseInt(item.hex.slice(1), 16);
        const entry: PaletteEntry = {
          key: item.key,
          hex: item.hex,
          role: item.role,
          ...(item.group ? { group: item.group } : {}),
          section,
          number: entries.length + 1,
          rgba: [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255],
        };
        entries.push(entry);
        this.byKey.set(entry.key, entry);
      }
    };
    add(raw.base, 'base');
    add(raw.custom, 'custom');
    this.entries = entries;
  }

  static load(path: string): Palette {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as RawPalette;
    return new Palette(raw.version, raw);
  }

  get base(): PaletteEntry[] {
    return this.entries.filter((e) => e.section === 'base');
  }

  get custom(): PaletteEntry[] {
    return this.entries.filter((e) => e.section === 'custom');
  }

  has(key: string): boolean {
    return this.byKey.has(key);
  }

  get(key: string): PaletteEntry {
    const entry = this.byKey.get(key);
    if (!entry) throw new Error(`Warna di luar palet: '${key}'`);
    return entry;
  }

  hexSet(): Set<string> {
    return new Set(this.entries.map((e) => e.hex));
  }
}

/** Kecerahan relatif 0..255, dipakai memilih warna teks label di atas swatch. */
export function luminance(entry: PaletteEntry): number {
  const [r, g, b] = entry.rgba;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
