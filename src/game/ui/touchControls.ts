import type { Spritesheet } from 'pixi.js';
import type { Translator } from '../../i18n';
import { createSpriteIcon } from './spriteIcon';

export type TouchButton = 'left' | 'right' | 'jump' | 'action';

const ICONS: Record<TouchButton, string> = {
  left: 'ui/arrow_left',
  right: 'ui/arrow_right',
  jump: 'ui/arrow_up',
  action: 'ui/glove',
};

/** Kontrol sentuh landscape: kiri/kanan di kiri, lompat dan aksi (Punch) di kanan. */
export class TouchControls {
  readonly element = document.createElement('div');
  readonly state: Record<TouchButton, boolean> = {
    left: false,
    right: false,
    jump: false,
    action: false,
  };

  constructor(misc: Spritesheet, miscUrl: string, t: Translator) {
    this.element.className = 'touch-controls';
    const left = document.createElement('div');
    left.className = 'touch-cluster touch-left';
    const right = document.createElement('div');
    right.className = 'touch-cluster touch-right';
    this.add(left, 'left', misc, miscUrl, t('ui.control.left'));
    this.add(left, 'right', misc, miscUrl, t('ui.control.right'));
    this.add(right, 'jump', misc, miscUrl, t('ui.control.jump'));
    this.add(right, 'action', misc, miscUrl, t('ui.control.action'));
    this.element.append(left, right);
  }

  private add(
    parent: HTMLElement,
    name: TouchButton,
    misc: Spritesheet,
    miscUrl: string,
    label: string,
  ): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `touch-button touch-${name}`;
    button.setAttribute('aria-label', label);
    button.append(createSpriteIcon(misc, miscUrl, ICONS[name], 2));
    const press = (value: boolean): void => {
      this.state[name] = value;
      button.classList.toggle('pressed', value);
    };
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(type, () => press(false));
    }
    button.addEventListener('contextmenu', (e) => e.preventDefault());
    parent.append(button);
  }

  releaseAll(): void {
    for (const name of Object.keys(this.state) as TouchButton[]) this.state[name] = false;
    for (const el of this.element.querySelectorAll('.pressed')) el.classList.remove('pressed');
  }

  dispose(): void {
    this.element.remove();
  }
}
