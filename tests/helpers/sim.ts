import { DEFAULT_CONFIG, type GameConfig } from '../../src/config';
import { LOCAL_PLAYER_ID, Simulation } from '../../src/core/game/simulation';
import type { PlayerState } from '../../src/core/game/types';
import { Layer } from '../../src/core/world/tileGrid';
import { loadGameData } from '../../src/data';

export function makeSim(config: GameConfig = DEFAULT_CONFIG, seed?: string): Simulation {
  const data = loadGameData();
  const id = (item: string): number => data.blockIds.numericId(item);
  return new Simulation({
    config,
    blocks: data.blockTable,
    stackLimit: (item) => data.items.get(item)?.stackMax ?? 1,
    ids: { dirt: id('basic_dirt'), grass: id('basic_grass'), stone: id('basic_stone') },
    ...(seed ? { seed } : {}),
  });
}

export function stepN(sim: Simulation, n: number): void {
  for (let i = 0; i < n; i++) sim.step();
}

export function localPlayer(sim: Simulation): PlayerState {
  return sim.state.players.get(LOCAL_PLAYER_ID) as PlayerState;
}

/** Menunggu pemain mendarat di tanah. */
export function settle(sim: Simulation): PlayerState {
  stepN(sim, 60);
  const player = localPlayer(sim);
  if (!player.onGround) throw new Error('Pemain belum mendarat.');
  return player;
}

/** Mencari tile padat pada kolom (anchor.tx + dx) dalam jangkauan vertikal. */
export function solidTargetAt(sim: Simulation, dx: number): { tx: number; ty: number } {
  const player = localPlayer(sim);
  const anchor = sim.anchorOf(player);
  for (let ty = anchor.ty - 2; ty <= anchor.ty + 2; ty++) {
    const tx = anchor.tx + dx;
    if (sim.state.blocks.solidity(sim.state.grid.getTile(Layer.Foreground, tx, ty)) === 'solid') {
      return { tx, ty };
    }
  }
  throw new Error(`Tidak ada blok padat pada dx=${dx}`);
}
