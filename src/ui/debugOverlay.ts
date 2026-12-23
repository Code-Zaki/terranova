import type { FrameStats } from '../core/perf/frameStats';
import type { Translator } from '../i18n';

export interface OverlayInfo {
  readonly sceneLabel: string;
  readonly viewport: string;
  readonly renderer: string;
  readonly extra?: readonly string[];
}

const REFRESH_MS = 250;

/** Panel debug: FPS dan waktu frame. F3 menampilkan/menyembunyikan; ketuk panel untuk mode ringkas. */
export class DebugOverlay {
  private readonly element: HTMLDivElement;
  private compact = false;
  private lastRefresh = -Infinity;
  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key === 'F3') {
      event.preventDefault();
      this.element.hidden = !this.element.hidden;
    }
  };

  constructor(
    parent: HTMLElement,
    private readonly t: Translator,
  ) {
    this.element = document.createElement('div');
    this.element.className = 'debug-overlay';
    this.element.setAttribute('role', 'status');
    this.element.addEventListener('click', () => {
      this.compact = !this.compact;
      this.lastRefresh = -Infinity;
    });
    window.addEventListener('keydown', this.onKey);
    parent.append(this.element);
  }

  update(nowMs: number, stats: FrameStats, info: OverlayInfo): void {
    if (nowMs - this.lastRefresh < REFRESH_MS || this.element.hidden) return;
    this.lastRefresh = nowMs;
    const t = this.t;
    const lines = [`${t('debug.fps')}: ${stats.fps.toFixed(0)}`];
    if (!this.compact) {
      lines.push(
        `${t('debug.frameTime')}: ${stats.averageMs.toFixed(1)} ms ${t('debug.average')}, p95 ${stats.p95Ms.toFixed(1)} ms`,
        `${t('debug.scene')}: ${info.sceneLabel}`,
        `${t('debug.viewport')}: ${info.viewport}`,
        `${t('debug.renderer')}: ${info.renderer}`,
        ...(info.extra ?? []),
        t('debug.hint'),
      );
    }
    this.element.textContent = lines.join('\n');
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
    this.element.remove();
  }
}
