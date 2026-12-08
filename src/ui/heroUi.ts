import gsap from 'gsap';
import { FINAL_TEXT, FLAVORS, STORY, type FlavorId } from '../config';
import { LOGO_LETTERS, LOGO_VIEWBOX } from '../data/logoLetters';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Camada de HTML da hero: logo gigante (letras separadas), frase de impacto, flash e dica de rolagem. */
export class HeroUI {
  private readonly root: HTMLElement;
  /** Elementos animados pela rolagem (via variáveis CSS). */
  readonly els: { tagline: HTMLElement; flavors: Map<FlavorId, HTMLElement>; names: HTMLElement; name: Map<FlavorId, HTMLElement>; final: HTMLElement };
  private readonly logo: HTMLElement;
  private readonly tagline: HTMLElement;
  private readonly flashEl: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly letters: SVGPathElement[] = [];
  private readonly words: HTMLElement[] = [];

  constructor(root: HTMLElement) {
    this.root = root;
    this.logo = this.query('#logo');
    this.tagline = this.query('#tagline');
    this.flashEl = this.query('#flash');
    this.hint = this.query('#scroll-hint');
    this.els = { tagline: this.tagline, flavors: new Map(), names: document.createElement('div'), name: new Map(), final: document.createElement('p') };
    this.buildCaptions();
    this.buildNames();
    this.buildFinal();
    this.buildLogo();
    this.splitTagline();
  }

  private query(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Elemento não encontrado: ${selector}`);
    return el;
  }

  /** Uma legenda (número + nome) por sabor, a partir do segundo; cada uma entra e sai pela rolagem. */
  private buildCaptions(): void {
    STORY.forEach((id, i) => {
      if (i === 0) return;
      const p = document.createElement('p');
      p.className = 'hero__flavor';
      p.setAttribute('aria-hidden', 'true');
      const n = document.createElement('span');
      n.className = 'hero__flavor-n';
      n.textContent = String(i + 1).padStart(2, '0');
      const name = document.createElement('span');
      name.className = 'hero__flavor-name';
      name.textContent = FLAVORS[id].name;
      const head = document.createElement('span');
      head.className = 'hero__flavor-head';
      head.append(n, name);
      const line = document.createElement('span');
      line.className = 'hero__flavor-line';
      line.textContent = FLAVORS[id].line;
      p.append(head, line);
      this.root.appendChild(p);
      this.els.flavors.set(id, p);
    });
  }

  /** Nomes embaixo das latas na fileira final (posicionados pela cena 3D a cada quadro). */
  private buildNames(): void {
    const wrap = this.els.names;
    wrap.className = 'hero__names';
    wrap.setAttribute('aria-hidden', 'true');
    for (const id of STORY) {
      const span = document.createElement('span');
      span.className = 'hero__name';
      const title = document.createElement('span');
      title.className = 'hero__name-t';
      title.textContent = FLAVORS[id].name;
      const line = document.createElement('span');
      line.className = 'hero__name-l';
      line.textContent = FLAVORS[id].line;
      span.append(title, line);
      wrap.appendChild(span);
      this.els.name.set(id, span);
    }
    this.root.appendChild(wrap);
  }

  /** Título da fileira final ("Escolha o seu ritmo." / "Pick your vibe."), no lugar da frase de abertura. */
  private buildFinal(): void {
    const p = this.els.final;
    p.className = 'hero__final';
    p.setAttribute('aria-hidden', 'true');
    const title = document.createElement('span');
    title.className = 'hero__final-t';
    title.textContent = FINAL_TEXT.title;
    const sub = document.createElement('span');
    sub.className = 'hero__final-s';
    sub.textContent = FINAL_TEXT.sub;
    p.append(title, sub);
    this.root.appendChild(p);
  }

  /** Coloca o nome de um sabor em (x, y) pixels da tela da hero. */
  placeName(id: FlavorId, x: number, y: number): void {
    const el = this.els.name.get(id);
    if (el) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateX(-50%)`;
  }

  /** Destaca o nome do sabor sob o mouse. */
  setNameActive(id: FlavorId, active: boolean): void {
    this.els.name.get(id)?.classList.toggle('is-active', active);
  }

  private buildLogo(): void {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', LOGO_VIEWBOX);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('hero__logo-svg');
    for (const d of LOGO_LETTERS) {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill-rule', 'evenodd');
      svg.appendChild(path);
      this.letters.push(path);
    }
    this.logo.appendChild(svg);
  }

  /** Separa a frase em palavras (cada uma dentro de uma "máscara") para animar a entrada. */
  private splitTagline(): void {
    const text = (this.tagline.textContent ?? '').trim();
    this.tagline.setAttribute('aria-label', text);
    this.tagline.textContent = '';
    text.split(/\s+/).forEach((word, i, all) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'w__i';
      inner.textContent = word;
      outer.appendChild(inner);
      this.tagline.appendChild(outer);
      if (i < all.length - 1) this.tagline.appendChild(document.createTextNode(' '));
      this.words.push(inner);
    });
  }

  /** Estado inicial (tudo escondido) antes da animação. */
  reset(): void {
    gsap.killTweensOf([...this.letters, ...this.words, this.hint]);
    gsap.set(this.letters, {
      opacity: 0,
      y: 700,
      scaleY: 0.4,
      rotate: (i: number) => (i % 2 ? 7 : -7),
      transformOrigin: '50% 100%',
    });
    gsap.set(this.words, { yPercent: 115, rotate: 5, opacity: 0 });
    gsap.set(this.hint, { opacity: 0 });
  }

  /** Estado final sem animação (para quem prefere menos movimento). */
  showFinal(): void {
    gsap.set(this.letters, { opacity: 1, y: 0, scaleY: 1, rotate: 0 });
    gsap.set(this.words, { yPercent: 0, rotate: 0, opacity: 1 });
    gsap.set(this.hint, { opacity: 1 });
  }

  introLogo(): gsap.core.Timeline {
    return gsap.timeline().to(this.letters, {
      opacity: 1,
      y: 0,
      scaleY: 1,
      rotate: 0,
      duration: 0.9,
      ease: 'back.out(1.5)',
      stagger: 0.09,
    });
  }

  introTagline(): gsap.core.Timeline {
    return gsap
      .timeline()
      .to(this.words, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.9, ease: 'power4.out', stagger: 0.08 })
      .to(this.hint, { opacity: 1, duration: 0.8, ease: 'power1.out' }, '-=0.3');
  }

  /** As letras "pulam" quando a lata bate no chão. */
  hit(): void {
    gsap.to(this.letters, {
      y: -60,
      duration: 0.13,
      ease: 'power2.out',
      yoyo: true,
      repeat: 1,
      stagger: { each: 0.035, from: 'center' },
      overwrite: 'auto',
    });
  }

  flash(): void {
    gsap.fromTo(this.flashEl, { opacity: 0.5 }, { opacity: 0, duration: 0.7, ease: 'power2.out' });
  }

  /** Paralaxe do mouse via variáveis CSS (-1 a 1). */
  setPointer(x: number, y: number): void {
    this.root.style.setProperty('--px', x.toFixed(3));
    this.root.style.setProperty('--py', y.toFixed(3));
  }
}