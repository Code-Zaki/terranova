import type { GameConfig } from '../../config/types';

export interface PunchTiming {
  /** Langkah simulasi tiap frame: antisipasi, ekstensi, benturan, pemulihan. */
  readonly frameSteps: readonly number[];
  /** Langkah (sejak mulai) saat damage diterapkan. */
  readonly impactStep: number;
  readonly totalSteps: number;
}

export function computePunchTiming(config: GameConfig): PunchTiming {
  const { frameMs, impactFrame } = config.punch;
  const frameSteps = frameMs.map((ms) => Math.max(1, Math.round((ms * config.sim.stepHz) / 1000)));
  const impactStep = frameSteps.slice(0, impactFrame).reduce((a, b) => a + b, 0);
  const totalSteps = frameSteps.reduce((a, b) => a + b, 0);
  return { frameSteps, impactStep, totalSteps };
}

/** Indeks frame animasi (0..3) untuk langkah ke-n sejak Punch dimulai. */
export function punchFrameIndex(timing: PunchTiming, step: number): number {
  let remaining = step;
  for (let i = 0; i < timing.frameSteps.length; i++) {
    remaining -= timing.frameSteps[i] as number;
    if (remaining < 0) return i;
  }
  return timing.frameSteps.length - 1;
}
