import { FINAL_TEXT } from '../config';

/**
 * Lata fina na lateral: enche conforme a pessoa rola a história e mostra em que sabor ela está.
 * Só mexe no HTML quando algo muda. A cor vem de --ink (acompanha o tema).
 */
export class ProgressCan {
  private readonly root = document.createElement('div');
  private readonly fill: SVGRectElement;
  private readonly num = document.createElement('span');
  private readonly name = document.createElement('span');
  private lastP = -1;
  private lastLabel = '';
  private lastOn = false;

  constructor() {
    this.root.className = 'pcan';
    this.root.setAttribute('aria-hidden', 'true');
    const NS = 'http://www.w3.org/2000/svg';
    const CAN = 'M10 14 Q10 6 18 6 H22 Q30 6 30 14 V92 Q30 98 24 98 H16 Q10 98 10 92 Z';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 40 104');
    svg.setAttribute('class', 'pcan__svg');
    const defs = document.createElementNS(NS, 'defs');
    const clip = document.createElementNS(NS, 'clipPath');
    clip.setAttribute('id', 'pcan-clip');
    const clipPath = document.createElementNS(NS, 'path');
    clipPath.setAttribute('d', CAN);
    clip.appendChild(clipPath);
    defs.appendChild(clip);
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('clip-path', 'url(#pcan-clip)');
    this.fill = document.createElementNS(NS, 'rect');
    this.fill.setAttribute('class', 'pcan__fill');
    this.fill.setAttribute('x', '0');
    this.fill.setAttribute('y', '0');
    this.fill.setAttribute('width', '40');
    this.fill.setAttribute('height', '104');
    g.appendChild(this.fill);
    const outline = document.createElementNS(NS, 'path');
    outline.setAttribute('d', CAN);
    outline.setAttribute('class', 'pcan__outline');
    const lid = document.createElementNS(NS, 'ellipse');
    lid.setAttribute('cx', '20');
    lid.setAttribute('cy', '8');
    lid.setAttribute('rx', '7');
    lid.setAttribute('ry', '2');
    lid.setAttribute('class', 'pcan__outline');
    svg.append(defs, g, outline, lid);
    const label = document.createElement('div');
    label.className = 'pcan__label';
    this.num.className = 'pcan__num';
    this.name.className = 'pcan__name';
    label.append(this.num, this.name);
    this.root.append(svg, label);
    document.body.appendChild(this.root);
    this.fill.style.transform = 'translateY(104px)';
  }

  /** `p` 0 a 1 (rolagem); `label` = [número, nome]; `on` = aparece. */
  set(p: number, label: readonly [string, string], on: boolean): void {
    if (on !== this.lastOn) {
      this.lastOn = on;
      this.root.classList.toggle('is-on', on);
    }
    if (Math.abs(p - this.lastP) > 0.0005) {
      this.lastP = p;
      this.fill.style.transform = `translateY(${((1 - Math.max(0, Math.min(1, p))) * 92 + 6).toFixed(1)}px)`;
    }
    const key = label[0] + label[1];
    if (key !== this.lastLabel) {
      this.lastLabel = key;
      this.num.textContent = label[0];
      this.name.textContent = label[1];
    }
  }

  dispose(): void {
    this.root.remove();
  }
}

/** Texto do rótulo da lata de progresso quando a história chega na fileira final. */
export const PROGRESS_FINAL: readonly [string, string] = ['✓', FINAL_TEXT.sub.replace('.', '')];