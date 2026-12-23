import type { GameConfig } from '../../config/types';
import { Inventory, type StackLimit } from '../inventory/inventory';
import {
  type TileRef,
  anchorTile,
  facingToward,
  isTileInRange,
  punchPose,
} from '../interaction/range';
import { computePunchTiming } from '../interaction/punchTiming';
import { moveBody, type SolidityQuery } from '../physics/body';
import { createPlayerPhysics, stepPlayerPhysics } from '../player/playerPhysics';
import { ManualClock, type Clock } from '../sim/clock';
import { type Command, CommandPipeline, type CommandResult, type EntityId } from '../sim/commands';
import { EventBus } from '../sim/eventBus';
import { SeededRng } from '../sim/rng';
import type { BlockTable } from '../world/blockTable';
import { Layer, OUT_OF_BOUNDS, TILE_AIR } from '../world/tileGrid';
import { type WorldGenIds, generateWorld } from '../world/worldGen';
import type { DropEntity, GameEvents, GameState, PlayerState, PunchRejectReason } from './types';

export interface SimulationOptions {
  readonly config: GameConfig;
  readonly blocks: BlockTable;
  readonly stackLimit: StackLimit;
  readonly ids: WorldGenIds;
  readonly seed?: string;
  readonly clock?: Clock;
}

export const LOCAL_PLAYER_ID: EntityId = 'player1';

export type SetMoveCommand = Command<'setMove', { dir: number }>;
export type SetJumpCommand = Command<'setJump', { held: boolean }>;
export type PunchCommand = Command<'punch', { tx: number; ty: number }>;

const DROP_SIZE = 12;

/** Simulasi game murni dan deterministik. Semua perubahan state lewat dispatch(command). */
export class Simulation {
  readonly state: GameState;
  readonly bus = new EventBus<GameEvents>();
  readonly pipeline: CommandPipeline<GameState, GameEvents>;
  readonly rng: SeededRng;
  readonly punchTiming;
  private readonly dt: number;
  private readonly query: SolidityQuery;

  constructor(private readonly options: SimulationOptions) {
    const { config } = options;
    const world = generateWorld(config, options.ids, options.seed);
    this.rng = SeededRng.fromSeed(`${options.seed ?? 'terranova-start'}:sim`);
    this.dt = 1 / config.sim.stepHz;
    this.punchTiming = computePunchTiming(config);
    this.state = {
      step: 0,
      grid: world.grid,
      blocks: options.blocks,
      players: new Map(),
      drops: [],
      nextDropId: 1,
      decor: world.decor,
      spawn: world.spawn,
    };
    const { grid, blocks } = this.state;
    this.query = (tx, ty) =>
      grid.getTile(Layer.Foreground, tx, ty) === OUT_OF_BOUNDS
        ? 'solid'
        : blocks.solidity(grid.getTile(Layer.Foreground, tx, ty));

    this.addPlayer(LOCAL_PLAYER_ID);
    this.pipeline = new CommandPipeline<GameState, GameEvents>({
      state: this.state,
      clock: options.clock ?? new ManualClock(0),
      rng: this.rng,
      bus: this.bus,
    });
    this.registerHandlers();
  }

  addPlayer(id: EntityId): PlayerState {
    const { config } = this.options;
    const player: PlayerState = {
      ...createPlayerPhysics(config, this.state.spawn.x, this.state.spawn.y),
      id,
      punch: null,
      inventory: new Inventory(config.inventory.slotCount, this.options.stackLimit),
    };
    this.state.players.set(id, player);
    return player;
  }

  dispatch(command: Command): CommandResult {
    return this.pipeline.dispatch(command);
  }

  /** Tile jangkar pemain saat ini. */
  anchorOf(player: PlayerState): TileRef {
    return anchorTile(player, this.options.config.tileSize);
  }

  /** Alasan penolakan Punch terhadap target, atau undefined bila valid saat ini. */
  punchBlockReason(
    player: PlayerState,
    tx: number,
    ty: number,
    ignoreBusy = false,
  ): PunchRejectReason | undefined {
    const { grid, blocks } = this.state;
    if (!grid.inBounds(tx, ty)) return 'out_of_bounds';
    if (!isTileInRange(this.anchorOf(player), { tx, ty }, this.options.config.interaction)) {
      return 'out_of_range';
    }
    const info = blocks.get(grid.getTile(Layer.Foreground, tx, ty));
    if (!info || info.hitsToBreak <= 0) return 'no_target';
    if (!ignoreBusy && player.punch) return 'busy';
    return undefined;
  }

  private registerHandlers(): void {
    this.pipeline.register<SetMoveCommand>('setMove', {
      validate: (state, cmd) =>
        !state.players.has(cmd.actorId)
          ? 'unknown_actor'
          : [-1, 0, 1].includes(cmd.payload.dir)
            ? undefined
            : 'invalid_direction',
      apply: (state, cmd) => {
        (state.players.get(cmd.actorId) as PlayerState).intent.moveX = cmd.payload.dir as
          -1 | 0 | 1;
      },
    });
    this.pipeline.register<SetJumpCommand>('setJump', {
      validate: (state, cmd) => (state.players.has(cmd.actorId) ? undefined : 'unknown_actor'),
      apply: (state, cmd) => {
        (state.players.get(cmd.actorId) as PlayerState).intent.jumpHeld = cmd.payload.held;
      },
    });
    this.pipeline.register<PunchCommand>('punch', {
      validate: (state, cmd) => {
        const player = state.players.get(cmd.actorId);
        if (!player) return 'unknown_actor';
        return this.punchBlockReason(player, cmd.payload.tx, cmd.payload.ty);
      },
      apply: (state, cmd, ctx) => {
        const player = state.players.get(cmd.actorId) as PlayerState;
        const target = { tx: cmd.payload.tx, ty: cmd.payload.ty };
        const anchor = this.anchorOf(player);
        player.facing = facingToward(anchor, target, player.facing);
        const pose = punchPose(anchor, target);
        player.punch = { targetX: target.tx, targetY: target.ty, pose, step: 0, impacted: false };
        ctx.emit('punchStarted', { actorId: player.id, tx: target.tx, ty: target.ty, pose });
      },
    });
  }

  /** Satu langkah simulasi (1 / stepHz detik). */
  step(): void {
    for (const player of this.state.players.values()) {
      stepPlayerPhysics(
        player,
        this.options.config,
        this.options.config.tileSize,
        this.query,
        this.dt,
      );
      this.stepPunch(player);
    }
    this.stepDrops();
    this.state.step++;
  }

  private stepPunch(player: PlayerState): void {
    const punch = player.punch;
    if (!punch) return;
    if (!punch.impacted && punch.step >= this.punchTiming.impactStep) {
      punch.impacted = true;
      this.resolveImpact(player, punch.targetX, punch.targetY);
    }
    punch.step++;
    if (punch.step >= this.punchTiming.totalSteps) player.punch = null;
  }

  /** Damage diterapkan pada langkah benturan setelah validasi ulang jangkauan dan target. */
  private resolveImpact(player: PlayerState, tx: number, ty: number): void {
    const { grid, blocks } = this.state;
    if (this.punchBlockReason(player, tx, ty, true) !== undefined) {
      this.bus.emit('punchWhiffed', { actorId: player.id, tx, ty });
      return;
    }
    const tileId = grid.getTile(Layer.Foreground, tx, ty);
    const info = blocks.get(tileId);
    if (!info) return;
    const hits =
      ((grid.getTileMeta(Layer.Foreground, tx, ty)?.['hits'] as number | undefined) ?? 0) + 1;
    if (hits >= info.hitsToBreak) {
      grid.setTile(Layer.Foreground, tx, ty, TILE_AIR);
      grid.deleteTileMeta(Layer.Foreground, tx, ty);
      this.bus.emit('blockBroken', { actorId: player.id, tx, ty, itemId: info.itemId });
      this.spawnDrop(
        info.dropItemId,
        1,
        (tx + 0.5) * this.options.config.tileSize,
        (ty + 0.5) * this.options.config.tileSize,
      );
    } else {
      grid.setTileMeta(Layer.Foreground, tx, ty, { hits });
      this.bus.emit('blockHit', {
        actorId: player.id,
        tx,
        ty,
        hits,
        hitsToBreak: info.hitsToBreak,
      });
    }
  }

  private spawnDrop(itemId: string, count: number, x: number, y: number): void {
    const { popSpeed } = this.options.config.drops;
    const drop: DropEntity = {
      id: this.state.nextDropId++,
      itemId,
      count,
      x,
      y,
      vx: (this.rng.next() * 2 - 1) * popSpeed * 0.6,
      vy: -popSpeed * (0.8 + this.rng.next() * 0.4),
      prevX: x,
      prevY: y,
      ageSteps: 0,
      onGround: false,
    };
    this.state.drops.push(drop);
    this.bus.emit('dropSpawned', { dropId: drop.id, itemId, x, y });
  }

  private stepDrops(): void {
    const { config } = this.options;
    const { drops, players } = this.state;
    const delaySteps = Math.round((config.drops.pickupDelayMs * config.sim.stepHz) / 1000);
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i] as DropEntity;
      drop.prevX = drop.x;
      drop.prevY = drop.y;
      drop.ageSteps++;
      const body = {
        x: drop.x,
        y: drop.y + DROP_SIZE / 2,
        vx: drop.vx,
        vy: Math.min(drop.vy + config.player.gravity * this.dt, config.player.maxFallSpeed),
        w: DROP_SIZE,
        h: DROP_SIZE,
        onGround: false,
      };
      moveBody(body, this.dt, config.tileSize, this.query);
      if (body.onGround) body.vx *= 0.7;
      drop.x = body.x;
      drop.y = body.y - DROP_SIZE / 2;
      drop.vx = Math.abs(body.vx) < 1 ? 0 : body.vx;
      drop.vy = body.vy;
      drop.onGround = body.onGround;

      if (drop.ageSteps < delaySteps) continue;
      for (const player of players.values()) {
        const dx = drop.x - player.x;
        const dy = drop.y - (player.y - player.h / 2);
        if (Math.hypot(dx, dy) > config.drops.pickupRadius) continue;
        const left = player.inventory.add(drop.itemId, drop.count);
        if (left < drop.count) {
          this.bus.emit('itemPickedUp', {
            actorId: player.id,
            dropId: drop.id,
            itemId: drop.itemId,
            count: drop.count - left,
          });
          drops.splice(i, 1);
        }
        break;
      }
    }
  }
}
