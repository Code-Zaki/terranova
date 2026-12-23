import { DEFAULT_CONFIG } from './defaults';
import { assertValidConfig } from './validate';

export type { DeepPartial, GameConfig, Size } from './types';
export { DEFAULT_CONFIG, createConfig } from './defaults';
export { ConfigError, assertValidConfig, validateConfig } from './validate';

assertValidConfig(DEFAULT_CONFIG);

/** Config aktif aplikasi. Divalidasi saat modul dimuat (fail-fast). */
export const CONFIG = DEFAULT_CONFIG;
