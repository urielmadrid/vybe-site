import { EFFECTS, type FlavorId } from '../config';

/**
 * Frutinhas 2D (SVG, formas chapadas, sem rosto, sem braços e sem pernas): três sobre a tampa da lata escolhida.
 * Ficam numa camada de HTML por cima da cena; o Hero projeta a tampa da lata na tela a cada quadro e chama `place`.
 * As animações (respirar, balançar de leve, pulinho, entrada com quique) são CSS; os estilos ficam em styles.css (.crew*).
 * Cada fruta é desenhada numa caixa 100 x 130 com a "linha de apoio" (base da fruta) em y = 88.
 */

interface Colors {
  body: string;
  dark: string;
  light: string;
}

const COLORS: Record<FlavorId, Colors> = {
  laranja: { body: '#FF8F1F', dark: '#E9680C', light: '#FFB45F' },
  verde: { body: '#8FDF55', dark: '#62C033', light: '#BDF191' },
  framboesa: { body: '#F2485A', dark: '#B81E30', light: '#FF7C89' },
};

/** A fruta inteira, só a forma e o enfeite de cima (folha, cabinho, coroa). */
function fruit(id: FlavorId, c: Colors): string {
  if (id === 'laranja') {
    return `
      <circle cx="50" cy="58" r="30" fill="${c.body}"/>
      <rect x="48.5" y="22" width="3" height="7" rx="1.5" fill="#6A8F2A"/>
      <path d="M51 25 C56 14 70 14 74 20 C68 28 58 30 51 25 Z" fill="#3FA34D"/>`;
  }
  if (id === 'verde') {
    return `
      <path d="M50 33 C58 23 79 27 81 50 C83 72 68 89 56 87 C52 86 48 86 44 87 C32 89 17 72 19 50 C21 27 42 23 50 33 Z" fill="${c.body}"/>
      <path d="M50 33 C50 25 53 19 58 15" stroke="#7A4F2A" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M55 24 C62 14 76 14 80 20 C73 29 62 30 55 24 Z" fill="#2F9A35"/>`;
  }
  return `
    <path d="M50 31 C73 29 83 48 79 64 C75 80 61 88 50 88 C39 88 25 80 21 64 C17 48 27 29 50 31 Z" fill="${c.body}"/>
    <g fill="${c.dark}" opacity=".5">
      <circle cx="34" cy="48" r="4.4"/><circle cx="66" cy="48" r="4.4"/><circle cx="50" cy="50" r="4.4"/>
      <circle cx="27" cy="64" r="4.4"/><circle cx="73" cy="64" r="4.4"/><circle cx="42" cy="65" r="4.4"/><circle cx="58" cy="65" r="4.4"/>
      <circle cx="35" cy="79" r="4.4"/><circle cx="65" cy="79" r="4.4"/><circle cx="50" cy="80" r="4.4"/>
    </g>
    <g fill="#3AA655">
      <path d="M50 32 L35 22 L47 38 Z"/><path d="M50 32 L65 22 L53 38 Z"/><path d="M50 32 L45 15 L55 15 Z"/>
    </g>`;
}

function markup(id: FlavorId): string {
  const c = COLORS[id];
  return `
  <svg viewBox="0 0 100 130" aria-hidden="true" focusable="false">
    <g class="m-lean"><g class="m-bob">${fruit(id, c)}</g></g>
  </svg>`;
}

/** Largura de cada bonequinho, posição do centro (na caixa de 300 x 170) e como se desencontram as animações. */
const MATES = [
  { w: 74, cx: 58, ph: '-0.6s', dur: '2.1s', k: 0.9 },
  { w: 98, cx: 150, ph: '-1.5s', dur: '2.5s', k: 1.1 },
  { w: 68, cx: 244, ph: '-0.2s', dur: '1.9s', k: 0.8 },
];
const SEAT = { x: 150, y: 110 }; // ponto da caixa que fica sobre o centro da tampa

export interface Crew2D {
  /** Entram um depois do outro, a partir de `delay` segundos. */
  show(delay: number, instant?: boolean): void;
  hide(instant?: boolean): void;
  /** Para onde está o cursor em relação ao grupo (-1 a 1 nos dois eixos); as frutinhas se inclinam para lá, com suavização. */
  look(tx: number, ty: number, dt: number): void;
  /** Pulinho de alegria (clique em cima deles). */
  cheer(): void;
  /** Painel ao lado (computador) ou embaixo (celular): para que lado se inclinam. */
  setLayout(sheet: boolean): void;
  /** Põe o grupo na tela: (x, y) = centro da tampa em pixels; `width` = largura que o grupo todo ocupa. */
  place(x: number, y: number, width: number): void;
  readonly visible: boolean;
  dispose(): void;
}

export function createCrew2D(id: FlavorId, parent: HTMLElement): Crew2D {
  const root = document.createElement('div');
  root.className = 'crew';
  root.dataset.flavor = id;
  root.setAttribute('aria-hidden', 'true');
  root.style.display = 'none';
  root.style.setProperty('--lx', '1');
  root.style.setProperty('--ly', '0');
  root.style.setProperty('--look-deg', `${EFFECTS.look.maxDeg}deg`);
  root.style.setProperty('--look-stretch', String(EFFECTS.look.stretch));
  root.style.setProperty('--ax', '0');
  root.style.setProperty('--ay', '0');

  const inner = document.createElement('div');
  inner.className = 'crew__inner';
  root.appendChild(inner);

  const mates: HTMLElement[] = [];
  MATES.forEach((m) => {
    const mate = document.createElement('div');
    mate.className = 'crew__mate';
    const h = m.w * 1.3;
    mate.style.width = `${m.w}px`;
    mate.style.left = `${m.cx - m.w / 2}px`;
    mate.style.top = `${SEAT.y - 0.677 * h}px`; // a linha do assento (y = 88 de 130) cai em SEAT.y
    mate.style.setProperty('--ph', m.ph);
    mate.style.setProperty('--dur', m.dur);
    mate.style.setProperty('--k', String(m.k)); // cada uma se inclina um pouco diferente
        const jump = document.createElement('div');
    jump.className = 'crew__jump';
    jump.innerHTML = markup(id);
    mate.appendChild(jump);
    mate.addEventListener('click', () => api.cheer());
    inner.appendChild(mate);
    mates.push(mate);
  });
  parent.appendChild(root);

  let hideTimer = 0;
  let ax = 0;
  let ay = 0;
  const reflow = (): void => void root.offsetWidth;

  const api: Crew2D = {
    get visible(): boolean {
      return root.style.display !== 'none';
    },
    show(delay: number, instant = false): void {
      window.clearTimeout(hideTimer);
      root.style.display = '';
      mates.forEach((mate, i) => mate.style.setProperty('--delay', instant ? '0s' : `${delay + i * 0.16}s`));
      reflow(); // sem isso a entrada (de escala 0 a 1) não anima
      root.classList.add('is-in');
    },
    hide(instant = false): void {
      mates.forEach((mate, i) => mate.style.setProperty('--delay', instant ? '0s' : `${i * 0.05}s`));
      root.classList.remove('is-in');
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        root.style.display = 'none';
      }, instant ? 0 : 900);
    },
    look(tx: number, ty: number, dt: number): void {
      const f = 1 - Math.exp(-dt * EFFECTS.look.follow);
      const nx = ax + (tx - ax) * f;
      const ny = ay + (ty - ay) * f;
      if (Math.abs(nx - ax) < 0.0005 && Math.abs(ny - ay) < 0.0005) return;
      ax = nx;
      ay = ny;
      root.style.setProperty('--ax', ax.toFixed(3));
      root.style.setProperty('--ay', ay.toFixed(3));
    },
    cheer(): void {
      for (const mate of mates) {
        mate.classList.remove('is-cheer');
        reflow();
        mate.classList.add('is-cheer');
        window.setTimeout(() => mate.classList.remove('is-cheer'), 900);
      }
    },
    setLayout(sheet: boolean): void {
      root.style.setProperty('--lx', sheet ? '0.25' : '1');
      root.style.setProperty('--ly', sheet ? '1' : '0');
    },
    place(x: number, y: number, width: number): void {
      const k = width / 300;
      inner.style.transform = `translate3d(${(x - SEAT.x).toFixed(1)}px, ${(y - SEAT.y).toFixed(1)}px, 0) scale(${k.toFixed(4)})`;
    },
    dispose(): void {
      window.clearTimeout(hideTimer);
      root.remove();
    },
  };
  return api;
}