/**
 * Confete de frutinhas em 2D (canvas) por cima da cena, atrás das frutinhas do painel.
 * Mistura bolinhas de suco, folhinhas e o ícone da fruta; só desenha enquanto há partículas vivas.
 */

type Kind = 'dot' | 'leaf' | 'icon' | 'mist';

interface Particle {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  age: number;
  life: number;
  color: string;
  g: number; // gravidade (px/s²)
}

export interface BurstOptions {
  /** Cores das bolinhas (a primeira vale mais). */
  colors: readonly string[];
  /** Imagem do ícone da fruta (opcional). */
  icon: CanvasImageSource | null;
  count: number;
  /** Velocidade de saída em px/s e escala geral dos tamanhos. */
  speed: number;
  scale: number;
  seconds: number;
  gravity: number;
  iconShare: number;
}

const LEAF = '#3FA34D';

export class FruitBurst {
  private readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private parts: Particle[] = [];
  private icon: CanvasImageSource | null = null;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private dirty = false;

  constructor(parent: HTMLElement) {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    this.canvas.className = 'hero__burst';
    this.canvas.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.canvas);
  }

  resize(w: number, h: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  get alive(): boolean {
    return this.parts.length > 0;
  }

  /** Estoura a partir de (x, y) em pixels, em leque para cima. */
  emit(x: number, y: number, o: BurstOptions): void {
    this.icon = o.icon;
    const r = (a: number, b: number): number => a + Math.random() * (b - a);
    for (let i = 0; i < o.count; i++) {
      const roll = Math.random();
      const kind: Kind = o.icon && roll < o.iconShare ? 'icon' : roll < 0.62 ? 'dot' : 'leaf';
      const ang = -Math.PI / 2 + r(-1.25, 1.25); // leque de ~140° para cima
      const sp = o.speed * r(0.45, 1);
      const size = (kind === 'icon' ? r(26, 40) : kind === 'leaf' ? r(13, 20) : r(5, 10)) * o.scale;
      this.parts.push({
        kind,
        x: x + r(-8, 8) * o.scale,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        rot: r(0, Math.PI * 2),
        vr: r(-7, 7),
        size,
        age: 0,
        life: o.seconds * r(0.7, 1),
        color: kind === 'leaf' ? LEAF : o.colors[Math.random() < 0.5 ? 0 : Math.floor(r(0, o.colors.length))],
        g: o.gravity,
      });
    }
    this.dirty = true;
  }

  /** Névoa fria (lata estalando): bolhas brancas e suaves que sobem, crescem e somem. */
  mist(x: number, y: number, count: number, scale: number, seconds: number): void {
    const r = (a: number, b: number): number => a + Math.random() * (b - a);
    for (let i = 0; i < count; i++) {
      this.parts.push({
        kind: 'mist',
        x: x + r(-26, 26) * scale,
        y: y + r(-4, 6) * scale,
        vx: r(-70, 70) * scale,
        vy: r(-150, -60) * scale,
        rot: 0,
        vr: 0,
        size: r(34, 62) * scale,
        age: -r(0, 0.18), // nascem escalonadas
        life: seconds * r(0.75, 1),
        color: '#ffffff',
        g: -20, // sobe um pouco mais devagar a cada instante
      });
    }
    this.dirty = true;
  }

  /** Avança e desenha. Sem partículas, não faz nada (só limpa uma vez ao acabar). */
  update(dt: number): void {
    if (!this.parts.length) {
      if (this.dirty) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.dirty = false;
      }
      return;
    }
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const drag = Math.exp(-dt * 1.7);
    this.parts = this.parts.filter((p) => {
      p.age += dt;
      if (p.age < 0) return true; // ainda não nasceu
      if (p.age >= p.life) return false;
      p.vx *= drag;
      p.vy = p.vy * drag + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const t = p.age / p.life;
      if (p.kind === 'mist') {
        const rad = p.size * (0.5 + t * 1.1);
        const grad = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        const a = 0.5 * (1 - t) * Math.min(1, p.age / 0.1);
        grad.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(p.x, p.y, rad, 0, Math.PI * 2);
        c.fill();
        return true;
      }
      const pop = Math.min(1, p.age / 0.12); // nascem crescendo
      const fade = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
      c.save();
      c.globalAlpha = Math.max(0, fade);
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.scale(pop, pop);
      if (p.kind === 'icon' && this.icon) {
        c.drawImage(this.icon, -p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.kind === 'leaf') {
        c.fillStyle = p.color;
        c.beginPath();
        c.ellipse(0, 0, p.size * 0.5, p.size * 0.24, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      return true;
    });
    if (!this.parts.length) {
      c.clearRect(0, 0, this.w, this.h);
      this.dirty = false;
    }
  }

  dispose(): void {
    this.parts = [];
    this.canvas.remove();
  }
}