/**
 * Cursor personalizado (só com mouse): um pontinho que segue o mouse e um anel que o acompanha de leve.
 * Sobre as latas o anel cresce e mostra o que a pessoa pode fazer ("Escolher", "Arraste", "Abrir").
 * As cores vêm de --ink, então ele acompanha a cor do sabor. Quem decide o modo é o Hero.
 */

export type CursorMode = 'off' | 'idle' | 'can' | 'selected' | 'lid' | 'drag';

const LABELS: Record<CursorMode, string> = {
  off: '',
  idle: '',
  can: 'Escolher',
  selected: 'Arraste',
  lid: 'Abrir',
  drag: '',
};

export class Cursor {
  private readonly root = document.createElement('div');
  private readonly ring = document.createElement('div');
  private readonly dot = document.createElement('div');
  private readonly label = document.createElement('span');
  private mode: CursorMode = 'off';
  private rx = 0;
  private ry = 0;
  private placed = false;

  constructor(parent: HTMLElement = document.body) {
    this.root.className = 'vcursor';
    this.root.dataset.mode = 'off';
    this.root.setAttribute('aria-hidden', 'true');
    this.ring.className = 'vcursor__ring';
    this.dot.className = 'vcursor__dot';
    this.label.className = 'vcursor__label';
    this.ring.appendChild(this.label);
    this.root.append(this.ring, this.dot);
    parent.appendChild(this.root);
  }

  /** (x, y) em pixels da janela; `mode` 'off' esconde o cursor (o do sistema volta). */
  update(x: number, y: number, mode: CursorMode, dt: number): void {
    if (mode !== this.mode) {
      this.mode = mode;
      this.root.dataset.mode = mode;
      this.label.textContent = LABELS[mode];
    }
    if (mode === 'off') {
      this.placed = false;
      return;
    }
    if (!this.placed) {
      this.rx = x;
      this.ry = y;
      this.placed = true;
    }
    const f = 1 - Math.exp(-dt * 16);
    this.rx += (x - this.rx) * f;
    this.ry += (y - this.ry) * f;
    this.dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    this.ring.style.transform = `translate3d(${this.rx.toFixed(1)}px, ${this.ry.toFixed(1)}px, 0)`;
  }

  dispose(): void {
    this.root.remove();
  }
}