import { INTRO_DONE_EVENT, NEXA } from '../config';

export interface MenuOptions {
  /** Rola até a fileira final. Sem isso (modo sem animação) o item "Sabores" não aparece. */
  onFlavors?: () => void;
}

/**
 * Barra mínima no topo, à direita: "Sabores" e o botão da Nexa.
 * Entra quando a abertura termina. Só aparece com itens: sem `NEXA.link` e sem `onFlavors` não monta nada.
 * O botão da Nexa rola até a seção #nexa (ou abre o endereço completo, se `NEXA.link` for um).
 */
export function mountMenu(opts: MenuOptions = {}): { show: () => void } {
  const items: HTMLElement[] = [];

  if (opts.onFlavors) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu__link';
    b.textContent = 'Sabores';
    b.addEventListener('click', opts.onFlavors);
    items.push(b);
  }

  if (NEXA.link) {
    const a = document.createElement('a');
    a.className = 'menu__cta';
    a.href = NEXA.link;
    a.textContent = NEXA.label;
    if (NEXA.link.startsWith('#')) {
      // link interno: rola até a seção sem mexer no endereço (o endereço com # é usado pelos links de sabor)
      a.addEventListener('click', (e) => {
        const target = document.getElementById(NEXA.link.slice(1));
        if (!target) return;
        e.preventDefault();
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      });
    } else {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    items.push(a);
  }

  if (items.length === 0) return { show: () => undefined };

  const nav = document.createElement('nav');
  nav.className = 'menu';
  nav.setAttribute('aria-label', 'Menu');
  nav.append(...items);
  document.body.appendChild(nav);

  const show = (): void => nav.classList.add('is-on');
  window.addEventListener(INTRO_DONE_EVENT, show, { once: true });
  return { show };
}