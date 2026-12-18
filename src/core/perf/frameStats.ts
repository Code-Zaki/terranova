/** Statistik waktu frame dengan ring buffer; murni dan bisa diuji. */
export class FrameStats {
  private readonly samples: number[] = [];
  private cursor = 0;

  constructor(readonly capacity = 120) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity harus >= 1.');
  }

  record(frameMs: number): void {
    if (!Number.isFinite(frameMs) || frameMs < 0) return;
    if (this.samples.length < this.capacity) {
      this.samples.push(frameMs);
    } else {
      this.samples[this.cursor] = frameMs;
      this.cursor = (this.cursor + 1) % this.capacity;
    }
  }

  get count(): number {
    return this.samples.length;
  }

  get averageMs(): number {
    if (this.samples.length === 0) return 0;
    return this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length;
  }

  get fps(): number {
    const avg = this.averageMs;
    return avg > 0 ? 1000 / avg : 0;
  }

  /** Persentil 95 (nearest-rank). */
  get p95Ms(): number {
    if (this.samples.length === 0) return 0;
    const sorted = [...this.samples].sort((a, b) => a - b);
    return sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] ?? 0;
  }

  get maxMs(): number {
    return this.samples.length === 0 ? 0 : Math.max(...this.samples);
  }

  reset(): void {
    this.samples.length = 0;
    this.cursor = 0;
  }
}
