import type { Translator } from '../../i18n';

/** Mobile hanya landscape: portrait pada perangkat sentuh menampilkan layar instruksi. Desktop tidak terpengaruh. */
export class OrientationGuard {
  readonly element = document.createElement('div');
  private blocked_ = false;
  private readonly refresh = (): void => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    this.blocked_ = coarse && window.innerHeight > window.innerWidth;
    this.element.hidden = !this.blocked_;
  };

  constructor(t: Translator) {
    this.element.className = 'rotate-guard';
    this.element.setAttribute('role', 'alert');
    const phone = document.createElement('div');
    phone.className = 'rotate-phone';
    const title = document.createElement('p');
    title.className = 'rotate-title';
    title.textContent = t('ui.rotate.title');
    const hint = document.createElement('p');
    hint.textContent = t('ui.rotate.hint');
    this.element.append(phone, title, hint);
    window.addEventListener('resize', this.refresh);
    window.addEventListener('orientationchange', this.refresh);
    this.refresh();
  }

  get blocked(): boolean {
    return this.blocked_;
  }

  dispose(): void {
    window.removeEventListener('resize', this.refresh);
    window.removeEventListener('orientationchange', this.refresh);
    this.element.remove();
  }
}
