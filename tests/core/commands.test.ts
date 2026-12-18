import { describe, expect, it } from 'vitest';
import { type Command, CommandPipeline, type CommandHandler } from '../../src/core/sim/commands';
import { ManualClock } from '../../src/core/sim/clock';
import { EventBus } from '../../src/core/sim/eventBus';
import { SeededRng } from '../../src/core/sim/rng';

interface State {
  counter: number;
}
type Events = { added: { by: string; total: number } };
type AddCommand = Command<'add', { amount: number }>;

const addHandler: CommandHandler<State, AddCommand, Events> = {
  validate: (_state, cmd) => (cmd.payload.amount <= 0 ? 'jumlah harus positif' : undefined),
  apply: (state, cmd, ctx) => {
    state.counter += cmd.payload.amount;
    ctx.emit('added', { by: cmd.actorId, total: state.counter });
  },
};

const setup = () => {
  const state: State = { counter: 0 };
  const bus = new EventBus<Events>();
  const pipeline = new CommandPipeline<State, Events>({
    state,
    clock: new ManualClock(),
    rng: SeededRng.fromSeed('cmd'),
    bus,
  });
  pipeline.register<AddCommand>('add', addHandler);
  return { state, bus, pipeline };
};

describe('CommandPipeline', () => {
  it('menerapkan command valid dan mengirim event setelahnya', () => {
    const { state, bus, pipeline } = setup();
    const seen: Events['added'][] = [];
    bus.on('added', (e) => seen.push(e));
    const result = pipeline.dispatch({ type: 'add', actorId: 'p1', payload: { amount: 3 } });
    expect(result).toEqual({ ok: true, eventCount: 1 });
    expect(state.counter).toBe(3);
    expect(seen).toEqual([{ by: 'p1', total: 3 }]);
  });

  it('menolak command tidak valid tanpa mengubah state atau mengirim event', () => {
    const { state, bus, pipeline } = setup();
    let events = 0;
    bus.on('added', () => events++);
    const result = pipeline.dispatch({ type: 'add', actorId: 'p1', payload: { amount: 0 } });
    expect(result).toEqual({ ok: false, reason: 'jumlah harus positif' });
    expect(state.counter).toBe(0);
    expect(events).toBe(0);
  });

  it('menolak command yang tidak dikenal', () => {
    const { pipeline } = setup();
    const result = pipeline.dispatch({ type: 'tidak_ada', actorId: 'p1', payload: {} });
    expect(result.ok).toBe(false);
  });

  it('menolak pendaftaran handler ganda', () => {
    const { pipeline } = setup();
    expect(() => pipeline.register<AddCommand>('add', addHandler)).toThrow(/sudah terdaftar/);
  });

  it('tidak mengirim event bila apply melempar galat', () => {
    const state: State = { counter: 0 };
    const bus = new EventBus<Events>();
    const pipeline = new CommandPipeline<State, Events>({
      state,
      clock: new ManualClock(),
      rng: SeededRng.fromSeed('x'),
      bus,
    });
    pipeline.register<AddCommand>('add', {
      validate: () => undefined,
      apply: (_s, cmd, ctx) => {
        ctx.emit('added', { by: cmd.actorId, total: 1 });
        throw new Error('rusak');
      },
    });
    let events = 0;
    bus.on('added', () => events++);
    expect(() => pipeline.dispatch({ type: 'add', actorId: 'p', payload: { amount: 1 } })).toThrow(
      'rusak',
    );
    expect(events).toBe(0);
  });
});
