import type { GameConfig, Size } from './types';

export class ConfigError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Konfigurasi tidak valid:\n- ${issues.join('\n- ')}`);
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

const isPositiveInt = (n: number): boolean => Number.isInteger(n) && n > 0;
const isPositive = (n: number): boolean => Number.isFinite(n) && n > 0;

/** Mengembalikan daftar masalah; daftar kosong berarti config valid. */
export function validateConfig(config: GameConfig): string[] {
  const issues: string[] = [];
  const { tileSize, chunkSize, world, view, character, sim } = config;

  if (!isPositiveInt(tileSize)) issues.push('tileSize harus bilangan bulat positif.');
  if (!isPositiveInt(chunkSize)) issues.push('chunkSize harus bilangan bulat positif.');
  const chunkOk = isPositiveInt(chunkSize);

  const checkSize = (name: string, size: Size): void => {
    if (!isPositiveInt(size.width) || !isPositiveInt(size.height)) {
      issues.push(`${name} harus berupa bilangan bulat positif.`);
      return;
    }
    if (chunkOk && (size.width % chunkSize !== 0 || size.height % chunkSize !== 0)) {
      issues.push(
        `${name} (${size.width}x${size.height}) harus kelipatan chunkSize (${chunkSize}).`,
      );
    }
  };
  checkSize('world.initial', world.initial);
  checkSize('world.max', world.max);
  if (world.initial.width > world.max.width || world.initial.height > world.max.height) {
    issues.push('world.initial tidak boleh melebihi world.max.');
  }

  for (const [name, size] of Object.entries(world.expansionSizes)) {
    if (!isPositiveInt(size)) {
      issues.push(`world.expansionSizes.${name} harus bilangan bulat positif.`);
    } else if (chunkOk && size % chunkSize !== 0) {
      issues.push(
        `world.expansionSizes.${name} (${size}) harus kelipatan chunkSize (${chunkSize}).`,
      );
    }
  }

  if (!isPositive(view.refRows)) issues.push('view.refRows harus positif.');
  if (!isPositive(view.minTilePx)) issues.push('view.minTilePx harus positif.');
  if (!isPositive(view.zoomMin)) issues.push('view.zoomMin harus positif.');
  if (!(view.zoomMin < view.zoomMax))
    issues.push('view.zoomMin harus lebih kecil dari view.zoomMax.');

  if (!isPositiveInt(character.spriteWidth) || !isPositiveInt(character.spriteHeight)) {
    issues.push('character.spriteWidth dan spriteHeight harus bilangan bulat positif.');
  }
  if (!isPositiveInt(sim.stepHz)) issues.push('sim.stepHz harus bilangan bulat positif.');
  if (!isPositiveInt(sim.maxStepsPerFrame)) {
    issues.push('sim.maxStepsPerFrame harus bilangan bulat >= 1.');
  }
  return issues;
}

export function assertValidConfig(config: GameConfig): void {
  const issues = validateConfig(config);
  if (issues.length > 0) throw new ConfigError(issues);
}
