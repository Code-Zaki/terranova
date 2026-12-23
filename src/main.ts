import './ui/styles.css';
import { Application } from 'pixi.js';
import { StartupError, runStartupChecks } from './boot/startupChecks';
import { CONFIG } from './config';
import { FrameStats } from './core/perf/frameStats';
import { validateSpriteRefs } from './data';
import blocksJson from './data/definitions/blocks.json';
import itemsJson from './data/definitions/items.json';
import { startGame } from './game/gameApp';
import { i18n } from './i18n';
import { frameNames, loadGameAssets } from './render/assets';
import { type ScaleMode, computeSceneScale, snapToDevicePixel } from './render/sceneScale';
import { SCENE_HEIGHT, SCENE_WIDTH, createTestScene } from './render/testScene';
import { DebugOverlay } from './ui/debugOverlay';
import { showFatalError } from './ui/fatalError';

async function boot(root: HTMLElement): Promise<void> {
  const { t, hasKey } = i18n;
  try {
    const data = runStartupChecks({
      config: CONFIG,
      rawData: { items: itemsJson, blocks: blocksJson },
      hasTranslation: hasKey,
    });

    const app = new Application();
    await app.init({
      background: 0x1b1a2e,
      resizeTo: window,
      antialias: false,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
      roundPixels: true,
      preference: 'webgl',
    });
    root.replaceChildren(app.canvas);

    const assets = await loadGameAssets(import.meta.env.BASE_URL);
    const spriteIssues = validateSpriteRefs(data, frameNames(assets.terrain));
    if (spriteIssues.length > 0) throw new StartupError(spriteIssues);

    if (new URLSearchParams(window.location.search).get('scene') === 'test') {
      runTestScene(app, assets.terrain, assets.character, t);
      return;
    }
    startGame({ root, app, assets, config: CONFIG, data, i18n });
  } catch (error) {
    const issues =
      error instanceof StartupError
        ? error.issues
        : [error instanceof Error ? error.message : String(error)];
    showFatalError(root, t('error.startup.title'), t('error.startup.hint'), issues);
    console.error(error);
  }
}

/** Scene uji Phase 0 (?scene=test): dipertahankan untuk memeriksa ketajaman tile dan garis celah. */
function runTestScene(
  app: Application,
  terrain: Parameters<typeof createTestScene>[0],
  character: Parameters<typeof createTestScene>[1],
  t: (key: string, params?: Record<string, string | number>) => string,
): void {
  const scene = createTestScene(terrain, character);
  app.stage.addChild(scene);
  let mode: ScaleMode = 'integer';
  let scale = 1;
  const layout = (): void => {
    const { width, height } = app.screen;
    scale = computeSceneScale(width, height, SCENE_WIDTH, SCENE_HEIGHT, mode);
    const resolution = app.renderer.resolution;
    scene.scale.set(scale);
    scene.position.set(
      snapToDevicePixel((width - SCENE_WIDTH * scale) / 2, resolution),
      snapToDevicePixel((height - SCENE_HEIGHT * scale) / 2, resolution),
    );
  };
  layout();
  app.renderer.on('resize', layout);
  app.canvas.addEventListener('pointerdown', () => {
    mode = mode === 'integer' ? 'fractional' : 'integer';
    layout();
  });
  const stats = new FrameStats();
  const overlay = new DebugOverlay(document.body, t);
  app.ticker.add((ticker) => {
    stats.record(ticker.deltaMS);
    overlay.update(performance.now(), stats, {
      sceneLabel: t(`debug.sceneMode.${mode}`, { scale: scale.toFixed(2) }),
      viewport: `${Math.round(app.screen.width)}x${Math.round(app.screen.height)} px CSS, DPR ${app.renderer.resolution}`,
      renderer: app.renderer.name,
    });
  });
}

const root = document.getElementById('app');
if (root) void boot(root);
