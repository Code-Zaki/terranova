import './ui/styles.css';
import { Application } from 'pixi.js';
import { runStartupChecks, StartupError } from './boot/startupChecks';
import { CONFIG } from './config';
import { FrameStats } from './core/perf/frameStats';
import { i18n } from './i18n';
import { frameNames, loadAtlas } from './render/atlasLoader';
import { computeSceneScale, snapToDevicePixel, type ScaleMode } from './render/sceneScale';
import { createTestScene, SCENE_HEIGHT, SCENE_WIDTH } from './render/testScene';
import { validateSpriteRefs } from './data';
import blocksJson from './data/definitions/blocks.json';
import itemsJson from './data/definitions/items.json';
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

    const sheet = await loadAtlas(`${import.meta.env.BASE_URL}assets/atlas.json`);
    const spriteIssues = validateSpriteRefs(data, frameNames(sheet));
    if (spriteIssues.length > 0) throw new StartupError(spriteIssues);

    const scene = createTestScene(sheet);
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
  } catch (error) {
    const issues =
      error instanceof StartupError
        ? error.issues
        : [error instanceof Error ? error.message : String(error)];
    showFatalError(root, t('error.startup.title'), t('error.startup.hint'), issues);
    console.error(error);
  }
}

const root = document.getElementById('app');
if (root) void boot(root);
