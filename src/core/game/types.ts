import type { EntityId } from '../sim/commands';
import type { Inventory } from '../inventory/inventory';
import type { PunchPose } from '../interaction/range';
import type { PlayerPhysics } from '../player/playerPhysics';
import type { BlockTable } from '../world/blockTable';
import type { TileGrid } from '../world/tileGrid';
import type { DecorInstance } from '../world/worldGen';

export interface PunchState {
  readonly targetX: number;
  readonly targetY: number;
  readonly pose: PunchPose;
  /** Langkah sejak Punch dimulai. */
  step: number;
  impacted: boolean;
}

export interface PlayerState extends PlayerPhysics {
  readonly id: EntityId;
  punch: PunchState | null;
  readonly inventory: Inventory;
}

export interface DropEntity {
  readonly id: number;
  readonly itemId: string;
  readonly count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  ageSteps: number;
  onGround: boolean;
}

export interface GameState {
  step: number;
  readonly grid: TileGrid;
  readonly blocks: BlockTable;
  readonly players: Map<EntityId, PlayerState>;
  readonly drops: DropEntity[];
  nextDropId: number;
  readonly decor: readonly DecorInstance[];
  readonly spawn: { readonly x: number; readonly y: number };
}

export interface GameEvents extends Record<string, unknown> {
  punchStarted: { actorId: EntityId; tx: number; ty: number; pose: PunchPose };
  blockHit: { actorId: EntityId; tx: number; ty: number; hits: number; hitsToBreak: number };
  blockBroken: { actorId: EntityId; tx: number; ty: number; itemId: string };
  punchWhiffed: { actorId: EntityId; tx: number; ty: number };
  dropSpawned: { dropId: number; itemId: string; x: number; y: number };
  itemPickedUp: { actorId: EntityId; dropId: number; itemId: string; count: number };
}

export type PunchRejectReason =
  'unknown_actor' | 'out_of_bounds' | 'out_of_range' | 'no_target' | 'busy';
