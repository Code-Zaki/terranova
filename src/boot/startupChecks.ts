import { type GameConfig, validateConfig } from '../config';
import {
  DataValidationError,
  type GameData,
  parseGameData,
  validateTranslationKeys,
} from '../data';

export class StartupError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Pemeriksaan startup gagal:\n- ${issues.join('\n- ')}`);
    this.name = 'StartupError';
    this.issues = issues;
  }
}

export interface StartupInput {
  readonly config: GameConfig;
  readonly rawData: unknown;
  readonly hasTranslation: (key: string) => boolean;
}

/** Mengumpulkan seluruh masalah config, data, dan terjemahan sekaligus (fail-fast). */
export function runStartupChecks(input: StartupInput): GameData {
  const issues: string[] = [...validateConfig(input.config)];
  let data: GameData | undefined;
  try {
    data = parseGameData(input.rawData);
  } catch (error) {
    if (error instanceof DataValidationError) issues.push(...error.issues);
    else throw error;
  }
  if (data) issues.push(...validateTranslationKeys(data, input.hasTranslation));
  if (issues.length > 0 || !data) throw new StartupError(issues);
  return data;
}
