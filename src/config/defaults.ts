import type { DeepPartial, GameConfig } from './types';

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function merge(base: unknown, override: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(override)) return override ?? base;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) result[key] = merge(base[key], value);
  }
  return result;
}

/** Nilai dasar sesuai Rancangan Teknis v0.4 (Bagian 1 dan 2.1). */
export const DEFAULT_CONFIG: GameConfig = deepFreeze({
  tileSize: 32,
  chunkSize: 20,
  world: {
    initial: { width: 100, height: 60 },
    max: { width: 300, height: 180 },
    expansionSizes: { small: 20, medium: 40, large: 60 },
  },
  view: { refRows: 20, minTilePx: 12, zoomMin: 0.5, zoomMax: 2 },
  character: { spriteWidth: 32, spriteHeight: 48 },
  sim: { stepHz: 60, maxStepsPerFrame: 5 },
  player: {
    hitboxWidth: 24,
    hitboxHeight: 44,
    runSpeed: 230,
    walkThreshold: 8,
    runThreshold: 130,
    runHysteresis: 25,
    accel: 600,
    friction: 1600,
    airControl: 0.8,
    gravity: 1800,
    maxFallSpeed: 900,
    jumpSpeed: 580,
    jumpCut: 0.45,
  },
  interaction: { rangeX: 3, rangeY: 2 },
  punch: { frameMs: [100, 50, 50, 80], impactFrame: 2 },
  drops: { pickupDelayMs: 300, pickupRadius: 26, popSpeed: 140 },
  inventory: { slotCount: 24 },
});

/** Membuat config dari DEFAULT_CONFIG dengan override parsial (tidak divalidasi). */
export function createConfig(overrides: DeepPartial<GameConfig> = {}): GameConfig {
  return deepFreeze(merge(DEFAULT_CONFIG, overrides) as GameConfig);
}
