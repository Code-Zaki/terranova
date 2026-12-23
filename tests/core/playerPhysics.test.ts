import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/config';
import type { SolidityQuery } from '../../src/core/physics/body';
import {
  type PlayerPhysics,
  createPlayerPhysics,
  stepPlayerPhysics,
} from '../../src/core/player/playerPhysics';

const T = 32;
const DT = 1 / 60;
const cfg = DEFAULT_CONFIG;

/** Lantai di baris 10 (y >= 320), dinding di kolom 20, dunia 0..40 x 0..30. */
const level: SolidityQuery = (tx, ty) => {
  if (tx < 0 || tx >= 40 || ty < 0 || ty >= 30) return 'solid';
  if (ty >= 10) return 'solid';
  if (tx === 20 && ty >= 6) return 'solid';
  return 'none';
};

const spawn = (x = 5 * T, y = 10 * T): PlayerPhysics => createPlayerPhysics(cfg, x, y);
const run = (p: PlayerPhysics, steps: number, q: SolidityQuery = level): void => {
  for (let i = 0; i < steps; i++) stepPlayerPhysics(p, cfg, T, q, DT);
};

describe('fisika pemain', () => {
  it('jatuh karena gravitasi lalu mendarat tepat di atas lantai', () => {
    const p = spawn(5 * T, 5 * T);
    run(p, 120);
    expect(p.onGround).toBe(true);
    expect(p.y).toBeCloseTo(10 * T, 5);
    expect(p.vy).toBeLessThan(cfg.player.gravity * DT + 1e-6);
  });

  it('berakselerasi bertahap: idle -> walk -> run, dan tidak melampaui runSpeed', () => {
    const p = spawn();
    run(p, 5);
    expect(p.locomotion).toBe('idle');
    p.intent.moveX = 1;
    const seen: string[] = [p.locomotion];
    for (let i = 0; i < 40; i++) {
      stepPlayerPhysics(p, cfg, T, level, DT);
      if (seen[seen.length - 1] !== p.locomotion) seen.push(p.locomotion);
    }
    expect(seen).toEqual(['idle', 'walk', 'run']);
    expect(p.vx).toBeLessThanOrEqual(cfg.player.runSpeed + 1e-9);
    expect(p.vx).toBeGreaterThan(cfg.player.runThreshold);
  });

  it('ketukan singkat menggeser karakter kurang dari satu tile', () => {
    const p = spawn();
    run(p, 5);
    const x0 = p.x;
    p.intent.moveX = 1;
    run(p, 6);
    p.intent.moveX = 0;
    run(p, 40);
    expect(p.x - x0).toBeGreaterThan(0);
    expect(p.x - x0).toBeLessThan(T);
  });

  it('melepas arah menghentikan karakter dengan gesekan', () => {
    const p = spawn();
    p.intent.moveX = 1;
    run(p, 60);
    p.intent.moveX = 0;
    run(p, 30);
    expect(p.vx).toBe(0);
    expect(p.locomotion).toBe('idle');
  });

  it('histeresis: status berlari tidak berkedip saat kecepatan berayun di sekitar ambang', () => {
    const p = spawn();
    p.onGround = true;
    p.runLatched = true;
    const { runThreshold, runHysteresis } = cfg.player;
    const states = new Set<string>();
    for (const v of [
      runThreshold + 1,
      runThreshold - 5,
      runThreshold + 2,
      runThreshold - runHysteresis + 2,
    ]) {
      p.vx = v;
      p.intent.moveX = 0;
      p.vy = 0;
      // hanya menguji pemilihan status melalui satu langkah tanpa gesekan berarti
      const copy = { ...p, intent: { ...p.intent } };
      stepPlayerPhysics(copy, { ...cfg, player: { ...cfg.player, friction: 1e-9 } }, T, level, DT);
      states.add(copy.locomotion);
    }
    expect(states).toEqual(new Set(['run']));
    p.runLatched = true;
    p.vx = runThreshold - runHysteresis - 10;
    const copy = { ...p, intent: { ...p.intent } };
    stepPlayerPhysics(copy, { ...cfg, player: { ...cfg.player, friction: 1e-9 } }, T, level, DT);
    expect(copy.locomotion).toBe('walk');
  });

  it('lompat mencapai ketinggian sesuai config, lompat variabel lebih pendek', () => {
    const full = spawn();
    run(full, 5);
    full.intent.jumpHeld = true;
    let minY = full.y;
    for (let i = 0; i < 60; i++) {
      stepPlayerPhysics(full, cfg, T, level, DT);
      minY = Math.min(minY, full.y);
    }
    const expected = cfg.player.jumpSpeed ** 2 / (2 * cfg.player.gravity);
    expect(10 * T - minY).toBeGreaterThan(expected * 0.9);
    expect(10 * T - minY).toBeLessThan(expected * 1.05);

    const cut = spawn();
    run(cut, 5);
    cut.intent.jumpHeld = true;
    run(cut, 3);
    cut.intent.jumpHeld = false;
    let cutMin = cut.y;
    for (let i = 0; i < 60; i++) {
      stepPlayerPhysics(cut, cfg, T, level, DT);
      cutMin = Math.min(cutMin, cut.y);
    }
    expect(10 * T - cutMin).toBeLessThan(10 * T - minY);
  });

  it('status udara: jump saat naik, fall saat turun', () => {
    const p = spawn();
    run(p, 5);
    p.intent.jumpHeld = true;
    run(p, 3);
    expect(p.locomotion).toBe('jump');
    run(p, 22);
    expect(p.locomotion).toBe('fall');
  });

  it('dinding menghentikan gerak horizontal dan tepi dunia bersifat padat', () => {
    const p = spawn(18 * T, 10 * T);
    p.intent.moveX = 1;
    run(p, 120);
    expect(p.x + p.w / 2).toBeLessThanOrEqual(20 * T + 1e-6);
    expect(p.vx).toBe(0);
    const edge = spawn(1 * T, 10 * T);
    edge.intent.moveX = -1;
    run(edge, 120);
    expect(edge.x - edge.w / 2).toBeGreaterThanOrEqual(0 - 1e-6);
  });

  it('langit-langit menghentikan lompat', () => {
    const ceiling: SolidityQuery = (tx, ty) =>
      ty >= 10 || ty <= 7 ? 'solid' : tx < 0 || tx > 40 ? 'solid' : 'none';
    const p = spawn();
    run(p, 5, ceiling);
    p.intent.jumpHeld = true;
    run(p, 30, ceiling);
    expect(p.y - p.h).toBeGreaterThanOrEqual(8 * T - 1e-6);
  });

  it('lolos celah setinggi 2 tile dan tidak lolos celah 1 tile', () => {
    const gap =
      (height: number): SolidityQuery =>
      (tx, ty) => {
        if (tx < 0 || tx > 30 || ty < 0 || ty > 20) return 'solid';
        if (ty >= 10) return 'solid';
        if (tx === 12 && (ty < 10 - height || ty >= 10)) return ty < 10 - height ? 'solid' : 'none';
        return 'none';
      };
    const two = spawn(8 * T, 10 * T);
    two.intent.moveX = 1;
    run(two, 120, gap(2));
    expect(two.x).toBeGreaterThan(13 * T);
    const one = spawn(8 * T, 10 * T);
    one.intent.moveX = 1;
    run(one, 120, gap(1));
    expect(one.x).toBeLessThan(12 * T);
  });

  it('platform satu arah: tembus dari bawah, mendarat dari atas', () => {
    const q: SolidityQuery = (tx, ty) => {
      if (tx < 0 || tx > 20 || ty < 0 || ty > 20) return 'solid';
      if (ty >= 12) return 'solid';
      if (ty === 10) return 'oneway';
      return 'none';
    };
    const below = spawn(5 * T, 12 * T);
    run(below, 5, q);
    below.intent.jumpHeld = true;
    run(below, 25, q);
    below.intent.jumpHeld = false;
    run(below, 120, q);
    expect(below.y).toBeCloseTo(10 * T, 5);
    const above = spawn(5 * T, 8 * T);
    run(above, 120, q);
    expect(above.y).toBeCloseTo(10 * T, 5);
  });

  it('jatuh pada kecepatan maksimum tidak menembus lantai', () => {
    const p = spawn(5 * T, 0);
    p.vy = cfg.player.maxFallSpeed;
    run(p, 200);
    expect(p.y).toBeLessThanOrEqual(10 * T + 1e-6);
    expect(p.onGround).toBe(true);
  });

  it('deterministik: input sama menghasilkan state sama', () => {
    const play = (): string => {
      const p = spawn();
      for (let i = 0; i < 300; i++) {
        p.intent.moveX = i % 120 < 60 ? 1 : -1;
        p.intent.jumpHeld = i % 50 < 10;
        stepPlayerPhysics(p, cfg, T, level, DT);
      }
      return `${p.x}|${p.y}|${p.vx}|${p.vy}|${p.locomotion}`;
    };
    expect(play()).toBe(play());
  });
});
