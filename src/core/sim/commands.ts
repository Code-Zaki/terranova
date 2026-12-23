import type { Clock } from './clock';
import type { EventBus } from './eventBus';
import type { SeededRng } from './rng';

export type EntityId = string;

/**
 * Semua perubahan state berasal dari command. Pemain, bot, dan kelak pemain
 * jarak jauh memakai jalur yang sama, sehingga server dapat mengambil alih validasi.
 */
export interface Command<T extends string = string, P = unknown> {
  readonly type: T;
  readonly actorId: EntityId;
  readonly payload: P;
}

export type CommandResult =
  | { readonly ok: true; readonly eventCount: number }
  | { readonly ok: false; readonly reason: string };

export interface CommandContext<E extends Record<string, unknown>> {
  readonly clock: Clock;
  readonly rng: SeededRng;
  emit<K extends keyof E>(type: K, payload: E[K]): void;
}

export interface CommandHandler<S, C extends Command, E extends Record<string, unknown>> {
  /** Mengembalikan alasan penolakan, atau undefined bila command valid. Tidak boleh mengubah state. */
  validate(state: Readonly<S>, command: C): string | undefined;
  apply(state: S, command: C, context: CommandContext<E>): void;
}

export interface CommandPipelineDeps<S, E extends Record<string, unknown>> {
  readonly state: S;
  readonly clock: Clock;
  readonly rng: SeededRng;
  readonly bus: EventBus<E>;
}

type BufferedEvent<E extends Record<string, unknown>> = { type: keyof E; payload: E[keyof E] };

export class CommandPipeline<S, E extends Record<string, unknown>> {
  private readonly handlers = new Map<string, CommandHandler<S, Command, E>>();

  constructor(private readonly deps: CommandPipelineDeps<S, E>) {}

  register<C extends Command>(type: C['type'], handler: CommandHandler<S, C, E>): void {
    if (this.handlers.has(type))
      throw new Error(`Handler untuk command '${type}' sudah terdaftar.`);
    this.handlers.set(type, handler as unknown as CommandHandler<S, Command, E>);
  }

  /** Memvalidasi lalu menerapkan command. Event baru dikirim setelah apply selesai tanpa galat. */
  dispatch(command: Command): CommandResult {
    const handler = this.handlers.get(command.type);
    if (!handler) return { ok: false, reason: `Command tidak dikenal: ${command.type}` };

    const reason = handler.validate(this.deps.state, command);
    if (reason !== undefined) return { ok: false, reason };

    const buffer: BufferedEvent<E>[] = [];
    const context: CommandContext<E> = {
      clock: this.deps.clock,
      rng: this.deps.rng,
      emit: (type, payload) => {
        buffer.push({ type, payload } as BufferedEvent<E>);
      },
    };
    handler.apply(this.deps.state, command, context);
    for (const event of buffer) this.deps.bus.emit(event.type, event.payload);
    return { ok: true, eventCount: buffer.length };
  }
}
