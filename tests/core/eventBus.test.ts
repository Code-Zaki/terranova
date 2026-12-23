import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/core/sim/eventBus';

type Events = { hit: { x: number }; ping: undefined };

describe('EventBus', () => {
  it('memanggil listener sesuai urutan pendaftaran', () => {
    const bus = new EventBus<Events>();
    const order: string[] = [];
    bus.on('hit', () => order.push('a'));
    bus.on('hit', () => order.push('b'));
    bus.emit('hit', { x: 1 });
    expect(order).toEqual(['a', 'b']);
  });

  it('mengirim payload dan mendukung off lewat fungsi kembalian', () => {
    const bus = new EventBus<Events>();
    const fn = vi.fn();
    const off = bus.on('hit', fn);
    bus.emit('hit', { x: 5 });
    off();
    bus.emit('hit', { x: 6 });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith({ x: 5 });
    expect(bus.listenerCount('hit')).toBe(0);
  });

  it('once hanya dipanggil satu kali', () => {
    const bus = new EventBus<Events>();
    const fn = vi.fn();
    bus.once('ping', fn);
    bus.emit('ping', undefined);
    bus.emit('ping', undefined);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('aman bila listener melepas dirinya saat emit', () => {
    const bus = new EventBus<Events>();
    const calls: string[] = [];
    const off = bus.on('hit', () => {
      calls.push('a');
      off();
    });
    bus.on('hit', () => calls.push('b'));
    bus.emit('hit', { x: 0 });
    bus.emit('hit', { x: 0 });
    expect(calls).toEqual(['a', 'b', 'b']);
  });

  it('clear menghapus semua listener', () => {
    const bus = new EventBus<Events>();
    bus.on('hit', () => undefined);
    bus.clear();
    expect(bus.listenerCount('hit')).toBe(0);
  });
});
