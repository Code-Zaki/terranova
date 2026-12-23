import type { GameConfig } from '../../config/types';
import { type Body, type SolidityQuery, moveBody } from '../physics/body';

export type Locomotion = 'idle' | 'walk' | 'run' | 'jump' | 'fall';

export interface PlayerIntent {
  moveX: -1 | 0 | 1;
  jumpHeld: boolean;
}

export interface PlayerPhysics extends Body {
  prevX: number;
  prevY: number;
  facing: 1 | -1;
  /** Status berlari menyala (dengan histeresis). */
  runLatched: boolean;
  locomotion: Locomotion;
  /** Langkah simulasi sejak locomotion berubah; dipakai memilih frame animasi. */
  animSteps: number;
  intent: PlayerIntent;
}

export function createPlayerPhysics(config: GameConfig, x: number, y: number): PlayerPhysics {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    w: config.player.hitboxWidth,
    h: config.player.hitboxHeight,
    onGround: false,
    prevX: x,
    prevY: y,
    facing: 1,
    runLatched: false,
    locomotion: 'fall',
    animSteps: 0,
    intent: { moveX: 0, jumpHeld: false },
  };
}

/**
 * Memilih status gerak dari kecepatan. Berlari menyala saat |vx| >= runThreshold dan
 * baru padam di bawah runThreshold - runHysteresis, sehingga animasi tidak berkedip.
 */
export function updateLocomotion(player: PlayerPhysics, config: GameConfig): Locomotion {
  const p = config.player;
  const speed = Math.abs(player.vx);
  if (player.onGround) {
    player.runLatched = player.runLatched
      ? speed >= p.runThreshold - p.runHysteresis
      : speed >= p.runThreshold;
  } else {
    player.runLatched = false;
  }
  if (!player.onGround) return player.vy < 0 ? 'jump' : 'fall';
  if (player.runLatched) return 'run';
  return speed >= p.walkThreshold ? 'walk' : 'idle';
}

/**
 * Satu langkah fisika pemain. Berlari bukan input terpisah: kecepatan terbentuk dari
 * lamanya arah ditahan (akselerasi) hingga runSpeed.
 */
export function stepPlayerPhysics(
  player: PlayerPhysics,
  config: GameConfig,
  tile: number,
  query: SolidityQuery,
  dt: number,
): void {
  const p = config.player;
  player.prevX = player.x;
  player.prevY = player.y;
  const { moveX, jumpHeld } = player.intent;
  const control = player.onGround ? 1 : p.airControl;

  if (moveX !== 0) {
    player.facing = moveX;
    const turning = Math.sign(player.vx) === -moveX;
    const accel = p.accel * control * (turning ? 2.5 : 1);
    player.vx += moveX * accel * dt;
    player.vx = Math.max(-p.runSpeed, Math.min(p.runSpeed, player.vx));
  } else {
    const drag = p.friction * control * dt;
    player.vx = Math.abs(player.vx) <= drag ? 0 : player.vx - Math.sign(player.vx) * drag;
  }

  if (jumpHeld && player.onGround) {
    player.vy = -p.jumpSpeed;
    player.onGround = false;
  } else if (!jumpHeld && player.vy < 0) {
    player.vy = Math.max(player.vy, -p.jumpSpeed * p.jumpCut);
  }

  player.vy = Math.min(player.vy + p.gravity * dt, p.maxFallSpeed);
  moveBody(player, dt, tile, query);

  const next = updateLocomotion(player, config);
  player.animSteps = next === player.locomotion ? player.animSteps + 1 : 0;
  player.locomotion = next;
}
