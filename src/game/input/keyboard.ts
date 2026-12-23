const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const JUMP = new Set(['Space', 'KeyW', 'ArrowUp']);

/** Status papan ketik: arah dan lompat. */
export class KeyboardInput {
  private readonly down = new Set<string>();
  private readonly onDown = (e: KeyboardEvent): void => {
    if (LEFT.has(e.code) || RIGHT.has(e.code) || JUMP.has(e.code)) e.preventDefault();
    this.down.add(e.code);
  };
  private readonly onUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };
  private readonly onBlur = (): void => this.down.clear();

  constructor() {
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', this.onBlur);
  }

  get moveX(): -1 | 0 | 1 {
    const left = [...LEFT].some((k) => this.down.has(k));
    const right = [...RIGHT].some((k) => this.down.has(k));
    return left === right ? 0 : left ? -1 : 1;
  }

  get jump(): boolean {
    return [...JUMP].some((k) => this.down.has(k));
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onDown);
    window.removeEventListener('keyup', this.onUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
