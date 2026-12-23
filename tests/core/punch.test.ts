import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, createConfig } from '../../src/config';
import { LOCAL_PLAYER_ID } from '../../src/core/game/simulation';
import type { GameEvents } from '../../src/core/game/types';
import { Layer, TILE_AIR } from '../../src/core/world/tileGrid';
import { localPlayer, makeSim, settle, solidTargetAt, stepN } from '../helpers/sim';

const punch = (sim: ReturnType<typeof makeSim>, tx: number, ty: number) =>
  sim.dispatch({ type: 'punch', actorId: LOCAL_PLAYER_ID, payload: { tx, ty } });

const record = (sim: ReturnType<typeof makeSim>) => {
  const log: string[] = [];
  for (const type of [
    'punchStarted',
    'blockHit',
    'blockBroken',
    'punchWhiffed',
    'dropSpawned',
    'itemPickedUp',
  ] as const) {
    sim.bus.on(type, ((payload: GameEvents[typeof type]) =>
      log.push(`${type}:${JSON.stringify(payload)}`)) as never);
  }
  return log;
};

const hits = (sim: ReturnType<typeof makeSim>, tx: number, ty: number): number =>
  (sim.state.grid.getTileMeta(Layer.Foreground, tx, ty)?.['hits'] as number | undefined) ?? 0;

describe('Punch dan jangkauan grid (Simulation)', () => {
  it('klik di luar jangkauan ditolak dan tidak menghasilkan damage', () => {
    const sim = makeSim();
    settle(sim);
    const anchor = sim.anchorOf(localPlayer(sim));
    const far = { tx: anchor.tx + 4, ty: anchor.ty + 1 };
    const log = record(sim);
    const result = punch(sim, far.tx, far.ty);
    expect(result).toEqual({ ok: false, reason: 'out_of_range' });
    stepN(sim, 40);
    expect(hits(sim, far.tx, far.ty)).toBe(0);
    expect(localPlayer(sim).punch).toBeNull();
    expect(log).toEqual([]);
  });

  it('di luar batas dunia dan target kosong juga ditolak', () => {
    const sim = makeSim();
    settle(sim);
    expect(punch(sim, -5, 10)).toEqual({ ok: false, reason: 'out_of_bounds' });
    const anchor = sim.anchorOf(localPlayer(sim));
    expect(punch(sim, anchor.tx, anchor.ty - 1)).toEqual({ ok: false, reason: 'no_target' });
  });

  it('pemain harus mendekat: target yang semula di luar jangkauan bisa dipukul setelah bergerak', () => {
    const sim = makeSim();
    const player = settle(sim);
    const anchor = sim.anchorOf(player);
    const colTarget = anchor.tx + 7;
    const findTarget = (): { tx: number; ty: number } | null => {
      const a = sim.anchorOf(player);
      for (let ty = a.ty - 2; ty <= a.ty + 2; ty++) {
        if (
          sim.state.blocks.solidity(sim.state.grid.getTile(Layer.Foreground, colTarget, ty)) ===
          'solid'
        ) {
          return { tx: colTarget, ty };
        }
      }
      return null;
    };
    const first = findTarget();
    expect(first).not.toBeNull();
    expect(punch(sim, colTarget, (first as { ty: number }).ty).ok).toBe(false);
    sim.dispatch({ type: 'setMove', actorId: LOCAL_PLAYER_ID, payload: { dir: 1 } });
    sim.dispatch({ type: 'setJump', actorId: LOCAL_PLAYER_ID, payload: { held: true } });
    for (let i = 0; i < 400 && sim.anchorOf(player).tx < colTarget - 2; i++) sim.step();
    sim.dispatch({ type: 'setMove', actorId: LOCAL_PLAYER_ID, payload: { dir: 0 } });
    sim.dispatch({ type: 'setJump', actorId: LOCAL_PLAYER_ID, payload: { held: false } });
    stepN(sim, 60);
    const target = findTarget();
    expect(target).not.toBeNull();
    expect(punch(sim, (target as { tx: number }).tx, (target as { ty: number }).ty).ok).toBe(true);
  });

  it('karakter menghadap target saat Punch', () => {
    const sim = makeSim();
    const player = settle(sim);
    const left = solidTargetAt(sim, -2);
    expect(punch(sim, left.tx, left.ty).ok).toBe(true);
    expect(player.facing).toBe(-1);
    stepN(sim, 40);
    const right = solidTargetAt(sim, 2);
    expect(punch(sim, right.tx, right.ty).ok).toBe(true);
    expect(player.facing).toBe(1);
  });

  it('damage diterapkan tepat pada langkah benturan, bukan sebelum atau sesudahnya', () => {
    const sim = makeSim();
    settle(sim);
    const target = solidTargetAt(sim, 2);
    punch(sim, target.tx, target.ty);
    const { impactStep, totalSteps } = sim.punchTiming;
    expect(impactStep).toBe(9);
    expect(totalSteps).toBe(17);
    for (let i = 0; i < impactStep; i++) {
      sim.step();
      expect(hits(sim, target.tx, target.ty), `langkah ${i}`).toBe(0);
    }
    sim.step();
    expect(hits(sim, target.tx, target.ty)).toBe(1);
    stepN(sim, totalSteps);
    expect(hits(sim, target.tx, target.ty)).toBe(1);
  });

  it('Punch yang sedang berjalan menolak Punch berikutnya (busy) sampai pemulihan selesai', () => {
    const sim = makeSim();
    settle(sim);
    const target = solidTargetAt(sim, 2);
    expect(punch(sim, target.tx, target.ty).ok).toBe(true);
    expect(punch(sim, target.tx, target.ty)).toEqual({ ok: false, reason: 'busy' });
    stepN(sim, sim.punchTiming.totalSteps);
    expect(punch(sim, target.tx, target.ty).ok).toBe(true);
  });

  it('progres hit tetap tersimpan meski pemain berhenti memukul', () => {
    const sim = makeSim();
    settle(sim);
    const target = solidTargetAt(sim, 2);
    punch(sim, target.tx, target.ty);
    stepN(sim, sim.punchTiming.totalSteps);
    expect(hits(sim, target.tx, target.ty)).toBe(1);
    stepN(sim, 60 * 30);
    expect(hits(sim, target.tx, target.ty)).toBe(1);
    punch(sim, target.tx, target.ty);
    stepN(sim, sim.punchTiming.totalSteps);
    expect(hits(sim, target.tx, target.ty)).toBe(2);
  });

  it('blok hancur sesuai hitsToBreak, drop muncul, event berurutan', () => {
    const sim = makeSim();
    settle(sim);
    const target = solidTargetAt(sim, 2);
    const id = sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty);
    const need = sim.state.blocks.get(id)?.hitsToBreak ?? 0;
    expect(need).toBeGreaterThan(1);
    const log = record(sim);
    for (let i = 0; i < need; i++) {
      expect(punch(sim, target.tx, target.ty).ok).toBe(true);
      stepN(sim, sim.punchTiming.totalSteps);
    }
    expect(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty)).toBe(TILE_AIR);
    expect(sim.state.grid.getTileMeta(Layer.Foreground, target.tx, target.ty)).toBeUndefined();
    expect(sim.state.drops).toHaveLength(1);
    const kinds = log.map((l) => l.split(':')[0]);
    expect(kinds.filter((k) => k === 'blockHit')).toHaveLength(need - 1);
    expect(kinds.filter((k) => k === 'blockBroken')).toHaveLength(1);
    expect(kinds.indexOf('blockBroken')).toBeLessThan(kinds.indexOf('dropSpawned'));
  });

  it('batu butuh lebih banyak Punch daripada tanah', () => {
    const sim = makeSim();
    const dirt = sim.state.blocks.get(1);
    const stone = sim.state.blocks.get(3);
    expect(stone?.hitsToBreak ?? 0).toBeGreaterThan(dirt?.hitsToBreak ?? 99);
  });

  it('jangkauan divalidasi ulang saat benturan: pemain yang menjauh tidak memberi damage', () => {
    const sim = makeSim();
    const player = settle(sim);
    const target = solidTargetAt(sim, 3);
    const log = record(sim);
    expect(punch(sim, target.tx, target.ty).ok).toBe(true);
    player.y -= 32 * 8;
    stepN(sim, sim.punchTiming.totalSteps);
    expect(hits(sim, target.tx, target.ty)).toBe(0);
    expect(log.some((l) => l.startsWith('punchWhiffed'))).toBe(true);
  });

  it('blok lain tidak terpengaruh dan tile hancur tidak lagi padat (kolisi tetap konsisten)', () => {
    const sim = makeSim();
    settle(sim);
    const target = solidTargetAt(sim, 2);
    const neighbour = sim.state.grid.getTile(Layer.Foreground, target.tx + 1, target.ty);
    const need =
      sim.state.blocks.get(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty))
        ?.hitsToBreak ?? 0;
    for (let i = 0; i < need; i++) {
      punch(sim, target.tx, target.ty);
      stepN(sim, sim.punchTiming.totalSteps);
    }
    expect(
      sim.state.blocks.solidity(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty)),
    ).toBe('none');
    expect(sim.state.grid.getTile(Layer.Foreground, target.tx + 1, target.ty)).toBe(neighbour);
  });

  it('drop jatuh ke tanah, lalu diambil lewat pickup setelah jeda dan masuk inventory', () => {
    const sim = makeSim();
    const player = settle(sim);
    const target = solidTargetAt(sim, 2);
    const need =
      sim.state.blocks.get(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty))
        ?.hitsToBreak ?? 0;
    for (let i = 0; i < need; i++) {
      punch(sim, target.tx, target.ty);
      stepN(sim, sim.punchTiming.totalSteps);
    }
    const drop = sim.state.drops[0];
    expect(drop).toBeDefined();
    const log = record(sim);
    expect(player.inventory.slots.every((s) => s === null)).toBe(true);

    stepN(sim, 40);
    expect(drop?.onGround).toBe(true);
    const below = sim.state.grid.getTile(
      Layer.Foreground,
      Math.floor((drop?.x ?? 0) / 32),
      Math.floor(((drop?.y ?? 0) + 8) / 32),
    );
    expect(sim.state.blocks.solidity(below)).toBe('solid');

    const d = drop as NonNullable<typeof drop>;
    d.x = player.x + 10;
    d.y = player.y - 6;
    d.vx = 0;
    d.vy = 0;
    stepN(sim, 2);
    expect(sim.state.drops).toHaveLength(0);
    expect(player.inventory.countOf(d.itemId)).toBe(1);
    expect(log.filter((l) => l.startsWith('itemPickedUp'))).toHaveLength(1);
  });

  it('pickup menghormati jeda dan jarak', () => {
    const sim = makeSim();
    const player = settle(sim);
    const delay = Math.round((DEFAULT_CONFIG.drops.pickupDelayMs * 60) / 1000);
    const target = solidTargetAt(sim, 1);
    const need =
      sim.state.blocks.get(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty))
        ?.hitsToBreak ?? 0;
    for (let i = 0; i < need; i++) {
      punch(sim, target.tx, target.ty);
      stepN(sim, sim.punchTiming.totalSteps);
    }
    expect(sim.state.drops.length).toBe(1);
    const drop = sim.state.drops[0]!;
    // dekatkan drop ke pemain dan percepat umur: tidak diambil sebelum jeda
    drop.x = player.x;
    drop.y = player.y - 10;
    drop.ageSteps = 0;
    stepN(sim, delay - 2);
    expect(sim.state.drops).toHaveLength(1);
    stepN(sim, 4);
    expect(sim.state.drops).toHaveLength(0);
  });

  it('konfigurasi jangkauan dapat diubah lewat config', () => {
    const sim = makeSim(createConfig({ interaction: { rangeX: 1, rangeY: 1 } }));
    settle(sim);
    const anchor = sim.anchorOf(localPlayer(sim));
    expect(punch(sim, anchor.tx + 2, anchor.ty + 1).ok).toBe(false);
  });

  it('simulasi dengan seed dan input sama menghasilkan dunia dan drop yang sama', () => {
    const run = (): string => {
      const sim = makeSim();
      settle(sim);
      const target = solidTargetAt(sim, 2);
      for (let i = 0; i < 4; i++) {
        punch(sim, target.tx, target.ty);
        stepN(sim, sim.punchTiming.totalSteps);
      }
      return JSON.stringify([
        sim.state.drops.map((d) => [d.x, d.y, d.vx, d.vy]),
        sim.rng.getState(),
      ]);
    };
    expect(run()).toBe(run());
  });
});
