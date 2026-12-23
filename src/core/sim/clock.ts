/** Sumber waktu yang disuntikkan, supaya simulasi tidak bergantung pada jam global. */
export interface Clock {
  /** Waktu dinding dalam milidetik sejak epoch Unix. */
  nowMs(): number;
}

/** Jam manual untuk tes dan simulasi yang dipercepat. */
export class ManualClock implements Clock {
  private current: number;

  constructor(startMs = 0) {
    this.current = startMs;
  }

  nowMs(): number {
    return this.current;
  }

  advance(ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) throw new RangeError('advance membutuhkan ms >= 0.');
    this.current += ms;
  }

  set(ms: number): void {
    this.current = ms;
  }
}
