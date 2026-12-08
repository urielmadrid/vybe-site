import { FLAVORS, PANEL, type FlavorId } from '../config';
import { STORIES } from '../data/stories';
import { openVibeCard } from './vibeCard';

export interface FlavorPanelOptions {
  /** Chamado quando a pessoa fecha o painel (botão ×, tecla Esc). */
  onClose: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Painel com a história do sabor escolhido: na lateral (computador) ou embaixo (celular).
 * As cores vêm de STORIES[id].theme. Trocar de sabor com o painel aberto faz uma troca suave do conteúdo.
 */
export class FlavorPanel {
  private readonly root: HTMLElement;
  private readonly scroller: HTMLElement;
  private readonly closeBtn: HTMLButtonElement;
  private current: FlavorId | null = null;
  private swapTimer = 0;
  private readonly opts: FlavorPanelOptions;

  constructor(opts: FlavorPanelOptions) {
    this.opts = opts;
    const st = document.documentElement.style;
    st.setProperty('--fp-max-w', `${PANEL.maxWidth}px`);
    st.setProperty('--fp-w-vw', String(PANEL.widthVw));
    st.setProperty('--fp-m', `${PANEL.margin}px`);
    st.setProperty('--fp-sheet-max', `${PANEL.sheetMaxHeight}px`);
    st.setProperty('--fp-sheet-vh', String(PANEL.sheetVh));

    this.root = el('aside', 'fpanel');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'false');
    this.root.setAttribute('aria-labelledby', 'fpanel-title');
    this.root.setAttribute('aria-hidden', 'true');
    this.root.tabIndex = -1;

    this.closeBtn = el('button', 'fpanel__close');
    this.closeBtn.type = 'button';
    this.closeBtn.setAttribute('aria-label', 'Fechar');
    this.closeBtn.textContent = '×';
    this.closeBtn.addEventListener('click', () => this.opts.onClose());

    this.scroller = el('div', 'fpanel__scroll');
    this.root.append(this.closeBtn, this.scroller);
    document.body.appendChild(this.root);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.opts.onClose();
    });
  }

  /** O elemento (foco) está dentro do painel? */
  contains(node: Node | null): boolean {
    return !!node && this.root.contains(node);
  }

  get isOpen(): boolean {
    return this.root.classList.contains('is-open');
  }

  /** Abre o painel (ou troca o conteúdo, se já estiver aberto). `delay` em segundos. */
  open(id: FlavorId, delay = 0): void {
    window.clearTimeout(this.swapTimer);
    if (this.isOpen && this.current !== id) {
      this.root.classList.add('is-swapping');
      this.swapTimer = window.setTimeout(() => {
        this.fill(id);
        this.scroller.scrollTop = 0;
        this.root.classList.remove('is-swapping');
      }, 200);
      return;
    }
    if (this.current !== id) this.fill(id);
    this.scroller.scrollTop = 0;
    this.swapTimer = window.setTimeout(() => {
      this.root.classList.add('is-open');
      this.root.setAttribute('aria-hidden', 'false');
    }, Math.max(0, delay * 1000));
  }

  close(): void {
    window.clearTimeout(this.swapTimer);
    this.root.classList.remove('is-open', 'is-swapping');
    this.root.setAttribute('aria-hidden', 'true');
  }

  private fill(id: FlavorId): void {
    this.current = id;
    const story = STORIES[id];
    const flavor = FLAVORS[id];
    const t = story.theme;
    const st = this.root.style;
    st.setProperty('--fp-bg1', t.bg1);
    st.setProperty('--fp-bg2', t.bg2);
    st.setProperty('--fp-ink', t.ink);
    st.setProperty('--fp-text', t.text);
    st.setProperty('--fp-accent', t.accent);
    st.setProperty('--fp-soft', t.soft);

    const body = this.scroller;
    body.replaceChildren();

    // decoração: fruta grande no canto e duas pequenas, bem clarinhas
    const deco = el('div', 'fpanel__deco');
    deco.setAttribute('aria-hidden', 'true');
    for (const cls of ['fpanel__fruit fpanel__fruit--big', 'fpanel__fruit fpanel__fruit--a', 'fpanel__fruit fpanel__fruit--b']) {
      const img = el('img', cls);
      img.src = flavor.icon;
      img.alt = '';
      img.decoding = 'async';
      deco.appendChild(img);
    }

    const kicker = el('p', 'fpanel__kicker', story.kicker);
    const title = el('h2', 'fpanel__title', story.title);
    title.id = 'fpanel-title';

    const forWho = el('p', 'fpanel__for');
    forWho.append(el('span', 'fpanel__for-label', 'Para quem é'), el('strong', undefined, story.forWho));

    body.append(deco, kicker, title, forWho);
    for (const p of story.paragraphs) body.appendChild(el('p', 'fpanel__p', p));

    body.appendChild(el('h3', 'fpanel__h3', story.traitsTitle));
    const ul = el('ul', 'fpanel__traits');
    for (const trait of story.traits) ul.appendChild(el('li', undefined, trait));
    body.appendChild(ul);

    body.appendChild(el('p', 'fpanel__punch', story.punch));
    const actions = el('div', 'fpanel__actions');
    actions.append(this.cardButton(id), this.shareButton(id));
    body.appendChild(actions);
  }

  /** Botão "Gerar cartão da vibe": cria a imagem de stories do sabor (ui/vibeCard.ts). */
  private cardButton(id: FlavorId): HTMLButtonElement {
    const btn = el('button', 'fpanel__share fpanel__share--main', 'Gerar cartão da vibe');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      btn.disabled = true;
      btn.textContent = 'Gerando…';
      openVibeCard(id, btn)
        .catch((err: unknown) => console.error('[VYBE] Cartão da vibe:', err))
        .finally(() => {
          btn.disabled = false;
          btn.textContent = 'Gerar cartão da vibe';
        });
    });
    return btn;
  }

  /** Botão "Copiar link": o endereço da página com #sabor, que abre direto neste sabor. */
  private shareButton(id: FlavorId): HTMLButtonElement {
    const btn = el('button', 'fpanel__share', 'Copiar link deste sabor');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      const url = `${location.origin}${location.pathname}${location.search}#${id}`;
      const done = (ok: boolean): void => {
        btn.textContent = ok ? 'Link copiado ✓' : 'Copie o link da barra de endereço';
        window.setTimeout(() => (btn.textContent = 'Copiar link deste sabor'), 1800);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => done(true), () => done(false));
        return;
      }
      const ta = document.createElement('textarea'); // plano B para páginas sem HTTPS
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      ta.remove();
      done(ok);
    });
    return btn;
  }
}