import type { TileRef } from '../../core/interaction/range';
import type { PunchInputPlanner } from './punchPlanner';

export interface PointerCallbacks {
  tileAt(clientX: number, clientY: number): TileRef;
  /** Faktor pengali zoom (>1 memperbesar). */
  onZoom(factor: number): void;
}

/** Pointer di kanvas: mouse (klik dan tahan), sentuh (pilih target), roda mouse dan pinch (zoom). */
export class PointerController {
  private readonly touches = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;

  private readonly onDown = (e: PointerEvent): void => {
    const tile = this.cb.tileAt(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      this.canvas.setPointerCapture(e.pointerId);
      this.planner.mouseDown(tile);
      return;
    }
    this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.touches.size === 1) this.planner.touchSelect(tile);
    if (this.touches.size === 2) this.pinchDistance = this.distance();
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') {
      this.planner.mouseMove(this.cb.tileAt(e.clientX, e.clientY));
      return;
    }
    const touch = this.touches.get(e.pointerId);
    if (!touch) return;
    touch.x = e.clientX;
    touch.y = e.clientY;
    if (this.touches.size === 2) {
      const now = this.distance();
      if (this.pinchDistance > 0 && now > 0) this.cb.onZoom(now / this.pinchDistance);
      this.pinchDistance = now;
    }
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') {
      this.planner.mouseUp();
      return;
    }
    this.touches.delete(e.pointerId);
    this.pinchDistance = 0;
  };

  private readonly onLeave = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && !this.canvas.hasPointerCapture(e.pointerId)) {
      this.planner.mouseLeave();
    }
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.cb.onZoom(Math.exp(-e.deltaY * 0.0015));
  };

  private readonly onContext = (e: Event): void => e.preventDefault();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly planner: PunchInputPlanner,
    private readonly cb: PointerCallbacks,
  ) {
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContext);
  }

  private distance(): number {
    const [a, b] = [...this.touches.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContext);
  }
}
