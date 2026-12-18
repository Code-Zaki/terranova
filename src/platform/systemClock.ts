import type { Clock } from '../core/sim/clock';

/** Jam sistem untuk aplikasi. Hanya platform yang boleh membaca waktu global. */
export const systemClock: Clock = { nowMs: () => Date.now() };
