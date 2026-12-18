export interface FixedStepOptions {
  readonly stepHz: number;
  readonly maxStepsPerFrame: number;
  /** Batas delta frame yang diterima (ms). Bawaan: 250. */
  readonly maxFrameMs?: number;
}

export interface AdvanceResult {
  /** Jumlah langkah simulasi yang dijalankan pada frame ini. */
  readonly steps: number;
  /** Fraksi menuju langkah berikutnya (0..1), untuk interpolasi render. */
  readonly alpha: number;
  /** Waktu yang dibuang agar simulasi tidak menumpuk (ms). */
  readonly droppedMs: number;
}

/** Loop simulasi langkah tetap dengan akumulator dan batas langkah per frame. */
export class FixedStepLoop {
  readonly stepMs: number;
  private readonly maxSteps: number;
  private readonly maxFrameMs: number;
  private accumulatorMs = 0;
  private totalSteps = 0;

  constructor(
    options: FixedStepOptions,
    private readonly onStep: (stepIndex: number, stepMs: number) => void,
  ) {
    if (!Number.isInteger(options.stepHz) || options.stepHz <= 0) {
      throw new RangeError('stepHz harus bilangan bulat > 0.');
    }
    if (!Number.isInteger(options.maxStepsPerFrame) || options.maxStepsPerFrame < 1) {
      throw new RangeError('maxStepsPerFrame harus bilangan bulat >= 1.');
    }
    this.stepMs = 1000 / options.stepHz;
    this.maxSteps = options.maxStepsPerFrame;
    this.maxFrameMs = options.maxFrameMs ?? 250;
  }

  get stepCount(): number {
    return this.totalSteps;
  }

  advance(frameDeltaMs: number): AdvanceResult {
    if (!Number.isFinite(frameDeltaMs) || frameDeltaMs < 0) {
      throw new RangeError('frameDeltaMs harus berupa bilangan >= 0.');
    }
    const accepted = Math.min(frameDeltaMs, this.maxFrameMs);
    let droppedMs = frameDeltaMs - accepted;
    this.accumulatorMs += accepted;

    let steps = 0;
    while (this.accumulatorMs >= this.stepMs && steps < this.maxSteps) {
      this.onStep(this.totalSteps++, this.stepMs);
      this.accumulatorMs -= this.stepMs;
      steps++;
    }
    if (this.accumulatorMs >= this.stepMs) {
      const surplus = Math.floor(this.accumulatorMs / this.stepMs) * this.stepMs;
      this.accumulatorMs -= surplus;
      droppedMs += surplus;
    }
    return { steps, alpha: this.accumulatorMs / this.stepMs, droppedMs };
  }

  reset(): void {
    this.accumulatorMs = 0;
    this.totalSteps = 0;
  }
}
