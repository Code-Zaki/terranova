import type { Spritesheet } from 'pixi.js';
import type { Inventory } from '../../core/inventory/inventory';
import type { Translator } from '../../i18n';
import { createSpriteIcon } from './spriteIcon';

const VISIBLE_SLOTS = 6;

/** Hotbar inventory minimal (panel kaca biru) agar hasil pickup terlihat. UI inventory penuh menyusul di Phase 3. */
export class Hotbar {
  readonly element = document.createElement('div');
  private signature = '';

  constructor(
    private readonly misc: Spritesheet,
    private readonly miscUrl: string,
    private readonly t: Translator,
  ) {
    this.element.className = 'hotbar glass-panel';
    this.element.setAttribute('role', 'list');
  }

  update(inventory: Inventory): void {
    const slots = inventory.slots.slice(0, VISIBLE_SLOTS);
    const signature = slots.map((s) => (s ? `${s.itemId}:${s.count}` : '-')).join('|');
    if (signature === this.signature) return;
    this.signature = signature;
    this.element.replaceChildren();
    slots.forEach((slot, index) => {
      const cell = document.createElement('div');
      cell.className = `hotbar-slot${index === inventory.selected ? ' selected' : ''}`;
      cell.setAttribute('role', 'listitem');
      if (slot) {
        cell.title = this.t(`item.${slot.itemId}.name`);
        cell.append(createSpriteIcon(this.misc, this.miscUrl, `icons/${slot.itemId}`, 1));
        const count = document.createElement('span');
        count.className = 'hotbar-count';
        count.textContent = String(slot.count);
        cell.append(count);
      }
      this.element.append(cell);
    });
  }

  dispose(): void {
    this.element.remove();
  }
}
