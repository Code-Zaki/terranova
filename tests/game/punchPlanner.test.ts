import { describe, expect, it } from 'vitest';
import { PunchInputPlanner } from '../../src/game/input/punchPlanner';

const anchor = { tx: 10, ty: 10 };
const tile = (tx: number, ty: number) => ({ tx, ty });

describe('PunchInputPlanner (desktop)', () => {
  it('klik mengirim Punch ke tile di bawah kursor; tanpa klik tidak mengirim apa pun', () => {
    const p = new PunchInputPlanner();
    p.mouseMove(tile(12, 10));
    expect(p.next(anchor, false)).toBeNull();
    p.mouseDown(tile(12, 10));
    expect(p.next(anchor, false)).toEqual(tile(12, 10));
  });

  it('menahan tombol mengulang Punch setiap kali pemain siap, dan target mengikuti kursor', () => {
    const p = new PunchInputPlanner();
    p.mouseDown(tile(12, 10));
    expect(p.next(anchor, true)).toBeNull();
    expect(p.next(anchor, false)).toEqual(tile(12, 10));
    p.mouseMove(tile(13, 11));
    expect(p.next(anchor, false)).toEqual(tile(13, 11));
    p.mouseUp();
    expect(p.next(anchor, false)).toBeNull();
  });

  it('target yang ditolak tidak dikirim ulang sampai target atau posisi pemain berubah', () => {
    const p = new PunchInputPlanner();
    p.mouseDown(tile(20, 10));
    expect(p.next(anchor, false)).toEqual(tile(20, 10));
    p.reportRejected(tile(20, 10), anchor);
    expect(p.next(anchor, false)).toBeNull();
    expect(p.next({ tx: 11, ty: 10 }, false)).toEqual(tile(20, 10));
    p.mouseMove(tile(21, 10));
    expect(p.next(anchor, false)).toEqual(tile(21, 10));
  });

  it('klik baru mereset penolakan; mouse keluar kanvas melepas tombol', () => {
    const p = new PunchInputPlanner();
    p.mouseDown(tile(20, 10));
    p.reportRejected(tile(20, 10), anchor);
    p.mouseUp();
    p.mouseDown(tile(20, 10));
    expect(p.next(anchor, false)).toEqual(tile(20, 10));
    p.mouseLeave();
    expect(p.next(anchor, false)).toBeNull();
    expect(p.indicatorTarget).toBeNull();
  });
});

describe('PunchInputPlanner (mobile)', () => {
  it('sentuh hanya memilih target; tombol aksi yang memukul', () => {
    const p = new PunchInputPlanner();
    p.touchSelect(tile(11, 10));
    expect(p.indicatorTarget).toEqual(tile(11, 10));
    expect(p.next(anchor, false)).toBeNull();
    p.setActionHeld(true);
    expect(p.next(anchor, false)).toEqual(tile(11, 10));
    p.setActionHeld(false);
    expect(p.next(anchor, false)).toBeNull();
  });

  it('tombol aksi tanpa target terpilih tidak melakukan apa pun', () => {
    const p = new PunchInputPlanner();
    p.setActionHeld(true);
    expect(p.next(anchor, false)).toBeNull();
  });

  it('target tetap terpilih saat pemain bergerak; setelah ditolak, dikirim lagi ketika posisi berubah', () => {
    const p = new PunchInputPlanner();
    p.touchSelect(tile(16, 10));
    p.setActionHeld(true);
    expect(p.next(anchor, false)).toEqual(tile(16, 10));
    p.reportRejected(tile(16, 10), anchor);
    expect(p.next(anchor, false)).toBeNull();
    expect(p.selected).toEqual(tile(16, 10));
    expect(p.next({ tx: 12, ty: 10 }, false)).toEqual(tile(16, 10));
  });

  it('indikator mengikuti perangkat input terakhir (mouse atau sentuh)', () => {
    const p = new PunchInputPlanner();
    p.mouseMove(tile(1, 1));
    p.touchSelect(tile(2, 2));
    expect(p.indicatorTarget).toEqual(tile(2, 2));
    p.mouseMove(tile(3, 3));
    expect(p.indicatorTarget).toEqual(tile(3, 3));
  });
});
