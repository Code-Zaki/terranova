import { type Application, Container } from 'pixi.js';
import {
  type ViewTransform,
  baseScale,
  clampCameraCenter,
  clampZoom,
  effectiveMinZoom,
  screenToTile,
  smoothFollow,
} from '../core/view/camera';
import { FrameStats } from '../core/perf/frameStats';
import { LOCAL_PLAYER_ID, Simulation } from '../core/game/simulation';
import type { PlayerState } from '../core/game/types';
import { type TileRef, tilesInRange } from '../core/interaction/range';
import { punchFrameIndex } from '../core/interaction/punchTiming';
import { FixedStepLoop } from '../core/sim/fixedStepLoop';
import type { GameConfig } from '../config';
import type { GameData } from '../data';
import type { I18n } from '../i18n';
import { BackgroundRenderer } from '../render/background';
import { CharacterView } from '../render/characterView';
import { DropsView } from '../render/dropsView';
import { OverlayRenderer } from '../render/overlays';
import { WorldRenderer, type TileSpriteDef } from '../render/worldRenderer';
import { createTreesView } from '../render/treesView';
import { snapToDevicePixel } from '../render/sceneScale';
import type { GameAssets } from '../render/assets';
import { DebugOverlay } from '../ui/debugOverlay';
import { KeyboardInput } from './input/keyboard';
import { PointerController } from './input/pointerController';
import { PunchInputPlanner } from './input/punchPlanner';
import { Hotbar } from './ui/hotbar';
import { OrientationGuard } from './ui/orientationGuard';
import { TouchControls } from './ui/touchControls';

export interface GameOptions {
  readonly root: HTMLElement;
  readonly app: Application;
  readonly assets: GameAssets;
  readonly config: GameConfig;
  readonly data: GameData;
  readonly i18n: I18n;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Merangkai simulasi, renderer, input, dan UI. Seluruh logika permainan berada di src/core. */
export function startGame(options: GameOptions): () => void {
  const { root, app, assets, config, data, i18n } = options;
  const { t } = i18n;
  const tile = config.tileSize;
  const params = new URLSearchParams(window.location.search);
  let debugGrid = params.get('grid') === '1';

  const id = (item: string): number => data.blockIds.numericId(item);
  const sim = new Simulation({
    config,
    blocks: data.blockTable,
    stackLimit: (item) => data.items.get(item)?.stackMax ?? 1,
    ids: { dirt: id('basic_dirt'), grass: id('basic_grass'), stone: id('basic_stone') },
  });
  const player = sim.state.players.get(LOCAL_PLAYER_ID) as PlayerState;
  const grid = sim.state.grid;

  const defs = new Map<number, TileSpriteDef>();
  for (const block of data.blocks.values()) {
    defs.set(id(block.itemId), { sprite: block.sprite, autotile: block.autotile === 'edge4' });
  }

  // --- scene graph ---
  const background = new BackgroundRenderer(assets);
  const world = new Container();
  const worldRenderer = new WorldRenderer(grid, data.blockTable, defs, assets.terrain, tile);
  const trees = createTreesView(sim.state.decor, assets.trees);
  const drops = new DropsView(assets.misc);
  const character = new CharacterView(assets, sim.punchTiming, 1000 / config.sim.stepHz);
  const overlays = new OverlayRenderer(assets.misc, tile);
  world.addChild(
    worldRenderer.container,
    trees,
    drops.container,
    character.container,
    overlays.container,
  );
  app.stage.addChild(background.container, world);

  // --- UI ---
  const miscUrl = `${assets.baseUrl}assets/misc.png`;
  const hotbar = new Hotbar(assets.misc, miscUrl, t);
  const guard = new OrientationGuard(t);
  const coarse = window.matchMedia('(pointer: coarse)').matches || params.get('touch') === '1';
  const touch = coarse ? new TouchControls(assets.misc, miscUrl, t) : null;
  document.body.append(hotbar.element, guard.element);
  if (touch) document.body.append(touch.element);
  const overlay = new DebugOverlay(document.body, t);
  const stats = new FrameStats();

  // --- input ---
  const keyboard = new KeyboardInput();
  const planner = new PunchInputPlanner();
  const camera = { x: player.x, y: player.y - player.h / 2, zoom: 1 };
  let view: ViewTransform = { viewW: 1, viewH: 1, camX: camera.x, camY: camera.y, scale: 1 };
  const pointers = new PointerController(app.canvas, planner, {
    tileAt: (cx, cy) => {
      const rect = app.canvas.getBoundingClientRect();
      return screenToTile(cx - rect.left, cy - rect.top, view, tile);
    },
    onZoom: (factor) => {
      camera.zoom *= factor;
    },
  });
  const onKey = (e: KeyboardEvent): void => {
    if (e.code === 'KeyG') debugGrid = !debugGrid;
  };
  window.addEventListener('keydown', onKey);

  let sentMove: -1 | 0 | 1 = 0;
  let sentJump = false;
  let flashTile: TileRef | null = null;
  let flashUntil = 0;

  // --- peristiwa simulasi -> tampilan ---
  const tileCenter = (tx: number, ty: number): { x: number; y: number } => ({
    x: (tx + 0.5) * tile,
    y: (ty + 0.5) * tile,
  });
  sim.bus.on('blockHit', (e) => {
    worldRenderer.setCrack(e.tx, e.ty, Math.min(3, Math.floor((e.hits * 4) / e.hitsToBreak)));
    const c = tileCenter(e.tx, e.ty);
    overlays.spawnSpark(c.x, c.y);
  });
  sim.bus.on('blockBroken', (e) => {
    worldRenderer.setCrack(e.tx, e.ty, null);
    worldRenderer.invalidateTile(e.tx, e.ty);
    const c = tileCenter(e.tx, e.ty);
    overlays.spawnSpark(c.x, c.y);
  });

  const loop = new FixedStepLoop(
    { stepHz: config.sim.stepHz, maxStepsPerFrame: config.sim.maxStepsPerFrame },
    () => sim.step(),
  );

  const applyInput = (): void => {
    const left = keyboard.moveX === -1 || (touch?.state.left ?? false);
    const right = keyboard.moveX === 1 || (touch?.state.right ?? false);
    const move: -1 | 0 | 1 = left === right ? 0 : left ? -1 : 1;
    if (move !== sentMove) {
      sentMove = move;
      sim.dispatch({ type: 'setMove', actorId: LOCAL_PLAYER_ID, payload: { dir: move } });
    }
    const jump = keyboard.jump || (touch?.state.jump ?? false);
    if (jump !== sentJump) {
      sentJump = jump;
      sim.dispatch({ type: 'setJump', actorId: LOCAL_PLAYER_ID, payload: { held: jump } });
    }
    planner.setActionHeld(touch?.state.action ?? false);
    const anchor = sim.anchorOf(player);
    const target = planner.next(anchor, player.punch !== null);
    if (target) {
      const result = sim.dispatch({
        type: 'punch',
        actorId: LOCAL_PLAYER_ID,
        payload: { tx: target.tx, ty: target.ty },
      });
      if (result.ok) {
        planner.reportAccepted();
      } else {
        planner.reportRejected(target, anchor);
        flashTile = target;
        flashUntil = performance.now() + 250;
      }
    }
  };

  const worldRect = {
    minX: grid.bounds.minX * tile,
    minY: grid.bounds.minY * tile,
    maxX: grid.bounds.maxX * tile,
    maxY: grid.bounds.maxY * tile,
  };

  const tick = (ticker: { deltaMS: number }): void => {
    const dt = ticker.deltaMS;
    const nowMs = performance.now();
    const timeSec = nowMs / 1000;
    stats.record(dt);

    const viewW = app.screen.width;
    const viewH = app.screen.height;
    let alpha = 1;
    if (guard.blocked) {
      touch?.releaseAll();
    } else {
      applyInput();
      alpha = loop.advance(dt).alpha;
    }

    // kamera
    const base = baseScale(viewH, config.view, tile);
    const minZoom = effectiveMinZoom(
      viewW,
      viewH,
      config.view,
      tile,
      worldRect.maxX - worldRect.minX,
      worldRect.maxY - worldRect.minY,
    );
    camera.zoom = clampZoom(camera.zoom, minZoom, config.view.zoomMax);
    const scale = base * camera.zoom;
    const px = lerp(player.prevX, player.x, alpha);
    const py = lerp(player.prevY, player.y, alpha) - player.h / 2;
    camera.x = smoothFollow(camera.x, px, dt);
    camera.y = smoothFollow(camera.y, py, dt);
    const clamped = clampCameraCenter(camera.x, camera.y, viewW / scale, viewH / scale, worldRect);
    camera.x = clamped.x;
    camera.y = clamped.y;
    view = { viewW, viewH, camX: camera.x, camY: camera.y, scale };

    const resolution = app.renderer.resolution;
    world.scale.set(scale);
    world.position.set(
      snapToDevicePixel(viewW / 2 - camera.x * scale, resolution),
      snapToDevicePixel(viewH / 2 - camera.y * scale, resolution),
    );

    const halfW = viewW / scale / 2 + tile;
    const halfH = viewH / scale / 2 + tile;
    worldRenderer.update({
      minX: camera.x - halfW,
      maxX: camera.x + halfW,
      minY: camera.y - halfH,
      maxY: camera.y + halfH,
    });
    background.update(viewW, viewH, camera, scale, base * 2, sim.state.spawn.y, timeSec);
    drops.update(sim.state.drops, alpha, timeSec);
    character.update(player, alpha);

    // indikator target, streak Punch, grid debug
    const target = planner.indicatorTarget;
    const valid = target
      ? sim.punchBlockReason(player, target.tx, target.ty, true) === undefined
      : false;
    const flashing =
      flashTile !== null &&
      target?.tx === flashTile.tx &&
      target.ty === flashTile.ty &&
      nowMs < flashUntil;
    overlays.drawIndicator(target, valid, flashing, timeSec);
    overlays.drawRangeGrid(
      debugGrid ? tilesInRange(sim.anchorOf(player), config.interaction, grid.bounds) : null,
    );
    if (player.punch && punchFrameIndex(sim.punchTiming, player.punch.step) >= 1) {
      const to = tileCenter(player.punch.targetX, player.punch.targetY);
      overlays.drawStreak({ x: player.x + player.facing * 16, y: player.y - 26 }, to);
    } else {
      overlays.drawStreak(null, null);
    }
    overlays.update(dt);
    hotbar.update(player.inventory);

    const anchor = sim.anchorOf(player);
    overlay.update(nowMs, stats, {
      sceneLabel: t('debug.sceneMode.integer', { scale: scale.toFixed(2) }),
      viewport: `${Math.round(viewW)}x${Math.round(viewH)} px CSS, DPR ${resolution}`,
      renderer: app.renderer.name,
      extra: [
        `${t('debug.position')}: x ${player.x.toFixed(0)} y ${player.y.toFixed(0)} | v ${player.vx.toFixed(0)},${player.vy.toFixed(0)} | ${player.locomotion}`,
        `${t('debug.world')}: tile jangkar ${anchor.tx},${anchor.ty} | chunk ${grid.chunkCount}`,
        `${t('debug.target')}: ${target ? `${target.tx},${target.ty} ${valid ? 'valid' : 'tidak valid'}` : '-'}`,
        `${t('debug.zoom')}: ${camera.zoom.toFixed(2)}x (min ${minZoom.toFixed(2)}) | ${t('debug.grid')}: ${debugGrid ? 'on' : 'off'}`,
      ],
    });
  };
  app.ticker.add(tick);
  root.dataset['game'] = 'ready';

  return () => {
    app.ticker.remove(tick);
    keyboard.dispose();
    pointers.dispose();
    window.removeEventListener('keydown', onKey);
    hotbar.dispose();
    guard.dispose();
    touch?.dispose();
    overlay.dispose();
  };
}
