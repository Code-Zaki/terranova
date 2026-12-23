import type { TileRef } from '../../core/interaction/range';

type Rejected = { tx: number; ty: number; ax: number; ay: number };

/**
 * Menentukan kapan Punch dikirim, tanpa DOM. Desktop: klik dan tahan pada tile di bawah kursor.
 * Mobile: sentuh untuk memilih target, tombol aksi (ditahan) memukul target terpilih.
 * Target yang ditolak tidak dikirim ulang sampai target atau posisi pemain berubah.
 */
export class PunchInputPlanner {
  hover: TileRef | null = null;
  selected: TileRef | null = null;
  private lastPointer: 'mouse' | 'touch' = 'mouse';
  private mouseHeld = false;
  private actionHeld = false;
  private rejected: Rejected | null = null;

  mouseDown(tile: TileRef): void {
    this.lastPointer = 'mouse';
    this.hover = tile;
    this.mouseHeld = true;
    this.rejected = null;
  }

  mouseMove(tile: TileRef): void {
    this.lastPointer = 'mouse';
    this.hover = tile;
  }

  mouseUp(): void {
    this.mouseHeld = false;
  }

  mouseLeave(): void {
    this.hover = null;
    this.mouseHeld = false;
  }

  touchSelect(tile: TileRef): void {
    this.lastPointer = 'touch';
    this.selected = tile;
    this.rejected = null;
  }

  setActionHeld(held: boolean): void {
    this.actionHeld = held;
    if (held) this.rejected = null;
  }

  /** Tile yang diberi indikator valid/tidak valid. */
  get indicatorTarget(): TileRef | null {
    return this.lastPointer === 'mouse' ? this.hover : this.selected;
  }

  private wanted(): TileRef | null {
    if (this.mouseHeld && this.hover) return this.hover;
    if (this.actionHeld && this.selected) return this.selected;
    return null;
  }

  /** Target Punch yang perlu dikirim pada frame ini, atau null. */
  next(anchor: TileRef, busy: boolean): TileRef | null {
    const target = this.wanted();
    if (!target || busy) return null;
    const r = this.rejected;
    if (r && r.tx === target.tx && r.ty === target.ty && r.ax === anchor.tx && r.ay === anchor.ty) {
      return null;
    }
    return target;
  }

  reportRejected(target: TileRef, anchor: TileRef): void {
    this.rejected = { tx: target.tx, ty: target.ty, ax: anchor.tx, ay: anchor.ty };
  }

  reportAccepted(): void {
    this.rejected = null;
  }
}
