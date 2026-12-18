import { describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/core/sim/clock';
import { CommandPipeline, type Command } from '../../src/core/sim/commands';
import { EventBus } from '../../src/core/sim/eventBus';
import { FixedStepLoop } from '../../src/core/sim/fixedStepLoop';
import { SeededRng } from '../../src/core/sim/rng';
import { boundsFromSize } from '../../src/core/world/bounds';
import { Layer, TileGrid } from '../../src/core/world/tileGrid';

type PlaceCmd = Command<'place', { x: number; y: number }>;
type Events = { placed: { x: number; y: number; id: number } };

/** Menjalankan simulasi kecil: loop + command + RNG + grid, lalu mengembalikan hash state. */
function runSimulation(seed: string, frameDeltas: readonly number[]): string {
  const grid = new TileGrid({ chunkSize: 20, bounds: boundsFromSize(100, 60) });
  const bus = new EventBus<Events>();
  const rng = SeededRng.fromSeed(seed);
  const pipeline = new CommandPipeline<TileGrid, Events>({
    state: grid,
    clock: new ManualClock(0),
    rng,
    bus,
  });
  pipeline.register<PlaceCmd>('place', {
    validate: (g, c) => (g.inBounds(c.payload.x, c.payload.y) ? undefined : 'di luar batas'),
    apply: (g, c, ctx) => {
      const id = 1 + ctx.rng.nextInt(3);
      g.setTile(Layer.Foreground, c.payload.x, c.payload.y, id);
      ctx.emit('placed', { ...c.payload, id });
    },
  });
  const log: string[] = [];
  bus.on('placed', (e) => log.push(`${e.x},${e.y}:${e.id}`));

  const loop = new FixedStepLoop({ stepHz: 60, maxStepsPerFrame: 5 }, (i) => {
    pipeline.dispatch({ type: 'place', actorId: 'p1', payload: { x: i % 100, y: (i * 7) % 60 } });
  });
  for (const delta of frameDeltas) loop.advance(delta);

  const tiles: number[] = [];
  for (const chunk of grid.chunks()) tiles.push(...chunk.foreground);
  return `${log.join('|')}#${tiles.join('')}#${rng.getState().join(',')}`;
}

describe('determinisme', () => {
  const deltas = Array.from({ length: 300 }, (_, i) => 10 + ((i * 13) % 30));

  it('input dan seed yang sama menghasilkan state yang sama', () => {
    expect(runSimulation('dunia-1', deltas)).toBe(runSimulation('dunia-1', deltas));
  });

  it('seed berbeda menghasilkan state berbeda', () => {
    expect(runSimulation('dunia-1', deltas)).not.toBe(runSimulation('dunia-2', deltas));
  });
});
