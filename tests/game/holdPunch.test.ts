import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_ID } from '../../src/core/game/simulation';
import { Layer, TILE_AIR } from '../../src/core/world/tileGrid';
import { PunchInputPlanner } from '../../src/game/input/punchPlanner';
import { localPlayer, makeSim, settle, solidTargetAt } from '../helpers/sim';

/** Meniru gameApp.applyInput: planner memutuskan, simulasi memvalidasi. */
function frame(
  sim: ReturnType<typeof makeSim>,
  planner: PunchInputPlanner,
  stats: { sent: number; rejected: number },
): void {
  const player = localPlayer(sim);
  const anchor = sim.anchorOf(player);
  const target = planner.next(anchor, player.punch !== null);
  if (target) {
    const result = sim.dispatch({ type: 'punch', actorId: LOCAL_PLAYER_ID, payload: target });
    stats.sent++;
    if (result.ok) planner.reportAccepted();
    else {
      stats.rejected++;
      planner.reportRejected(target, anchor);
    }
  }
  sim.step();
}

describe('input -> Punch (desktop dan mobile)', () => {
  it('desktop: menahan klik pada blok dalam jangkauan menghancurkannya tanpa klik berulang', () => {
    const sim = makeSim();
    settle(sim);
    const planner = new PunchInputPlanner();
    const target = solidTargetAt(sim, 2);
    planner.mouseDown(target);
    const stats = { sent: 0, rejected: 0 };
    for (let i = 0; i < 120; i++) frame(sim, planner, stats);
    expect(sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty)).toBe(TILE_AIR);
    // setelah blok hancur, menahan klik pada tile kosong hanya ditolak sekali (no_target)
    expect(stats.rejected).toBeLessThanOrEqual(1);
    expect(
      sim.state.drops.length + localPlayer(sim).inventory.slots.filter(Boolean).length,
    ).toBeGreaterThan(0);
  });

  it('desktop: klik di luar jangkauan ditolak sekali, tanpa damage dan tanpa spam command', () => {
    const sim = makeSim();
    settle(sim);
    const planner = new PunchInputPlanner();
    const anchor = sim.anchorOf(localPlayer(sim));
    const far = { tx: anchor.tx + 6, ty: anchor.ty + 1 };
    planner.mouseDown(far);
    const stats = { sent: 0, rejected: 0 };
    for (let i = 0; i < 120; i++) frame(sim, planner, stats);
    expect(stats.sent).toBe(1);
    expect(stats.rejected).toBe(1);
    expect(sim.state.grid.getTileMeta(Layer.Foreground, far.tx, far.ty)).toBeUndefined();
  });

  it('mobile: target terpilih di luar jangkauan tidak dipukul; setelah pemain mendekat, tombol aksi memukulnya', () => {
    const sim = makeSim();
    const player = settle(sim);
    const planner = new PunchInputPlanner();
    const anchor = sim.anchorOf(player);
    let target = { tx: anchor.tx + 5, ty: anchor.ty + 1 };
    planner.touchSelect(target);
    planner.setActionHeld(true);
    const stats = { sent: 0, rejected: 0 };
    for (let i = 0; i < 30; i++) frame(sim, planner, stats);
    expect(stats.rejected).toBe(1);
    expect(planner.selected).toEqual(target);

    // pemain bergerak mendekat (lompat agar melewati undakan 1 tile)
    sim.dispatch({ type: 'setMove', actorId: LOCAL_PLAYER_ID, payload: { dir: 1 } });
    sim.dispatch({ type: 'setJump', actorId: LOCAL_PLAYER_ID, payload: { held: true } });
    for (let i = 0; i < 400 && sim.anchorOf(player).tx < target.tx - 3; i++)
      frame(sim, planner, stats);
    sim.dispatch({ type: 'setMove', actorId: LOCAL_PLAYER_ID, payload: { dir: 0 } });
    sim.dispatch({ type: 'setJump', actorId: LOCAL_PLAYER_ID, payload: { held: false } });
    planner.setActionHeld(false);
    for (let i = 0; i < 60; i++) frame(sim, planner, stats);
    const near = sim.anchorOf(player);
    for (let ty = near.ty - 2; ty <= near.ty + 2; ty++) {
      if (
        sim.state.blocks.solidity(sim.state.grid.getTile(Layer.Foreground, target.tx, ty)) ===
        'solid'
      ) {
        target = { tx: target.tx, ty };
        break;
      }
    }
    planner.touchSelect(target);
    planner.setActionHeld(true);
    for (let i = 0; i < 40; i++) frame(sim, planner, stats);
    const hits = sim.state.grid.getTileMeta(Layer.Foreground, target.tx, target.ty)?.['hits'];
    const broken = sim.state.grid.getTile(Layer.Foreground, target.tx, target.ty) === TILE_AIR;
    expect(broken || (typeof hits === 'number' && hits > 0)).toBe(true);
  });
});
