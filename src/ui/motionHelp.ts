/**
 * Ajuda para quem vê a hero parada.
 * O site respeita a preferência "reduzir movimento" do sistema (no Windows, o interruptor
 * "Efeitos de animação" / "Mostrar animações no Windows"). Com ela desligada, a hero mostra só a
 * fileira final, sem animação. Aqui aparece um botão discreto que abre um popup com o passo a passo
 * para religar as animações. Só é montado quando a preferência está ativa.
 */

interface Guide {
  id: string;
  title: string;
  steps: string[];
}

/** Trechos entre ** viram negrito. */
const GUIDES: Guide[] = [
  {
    id: 'win11',
    title: 'Windows 11',
    steps: [
      'Aperte as teclas **Windows + I** para abrir as **Configurações**.',
      'Clique em **Acessibilidade** e depois em **Efeitos visuais**.',
      'Ligue **Efeitos de animação**.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'win10',
    title: 'Windows 10',
    steps: [
      'Aperte as teclas **Windows + I** para abrir as **Configurações**.',
      'Clique em **Facilidade de Acesso** e depois em **Vídeo**.',
      'Ligue **Mostrar animações no Windows**.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'win-perf',
    title: 'Windows: se a opção acima não aparecer ou não resolver',
    steps: [
      'Aperte **Windows + R**, digite **SystemPropertiesPerformance** e aperte **Enter**.',
      'Na aba **Efeitos Visuais**, escolha **Personalizado**.',
      'Marque **Animar controles e elementos dentro de janelas** e clique em **OK**.',
      'Feche o navegador por completo, abra de novo e entre no site.',
    ],
  },
  {
    id: 'mac',
    title: 'Mac',
    steps: [
      'Abra o menu **Apple** → **Ajustes do Sistema** (em versões antigas: **Preferências do Sistema**).',
      'Vá em **Acessibilidade** → **Tela** (ou **Vídeo**).',
      'Desligue **Reduzir movimento**.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'ios',
    title: 'iPhone ou iPad',
    steps: [
      'Abra os **Ajustes** → **Acessibilidade** → **Movimento**.',
      'Desligue **Reduzir Movimento**.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'android',
    title: 'Android',
    steps: [
      'Abra as **Configurações** → **Acessibilidade**.',
      'Procure por **Remover animações** (em alguns aparelhos fica em **Cor e movimento** ou **Melhorias de visibilidade**).',
      'Desligue a opção.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'linux',
    title: 'Linux (GNOME)',
    steps: [
      'Abra as **Configurações** → **Acessibilidade** → **Ver**.',
      'Desligue **Reduzir animação**.',
      'Volte ao navegador e atualize a página.',
    ],
  },
  {
    id: 'more',
    title: 'Se ainda não funcionar',
    steps: [
      'Feche o navegador por completo (todas as janelas) e abra de novo. Alguns navegadores só leem a configuração ao iniciar.',
      'Em acesso remoto (Área de Trabalho Remota) ou máquina virtual, o Windows costuma desligar as animações. Tente no computador de verdade.',
      'Em computador de trabalho ou escola, a configuração pode estar travada pela administração.',
      'Os nomes dos menus mudam um pouco entre versões do sistema; procure por "animações" ou "movimento" na busca das Configurações.',
    ],
  },
];

/** Qual bloco abrir já de início, conforme o aparelho. */
function defaultOpen(): Set<string> {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return new Set(['ios']);
  if (/Android/i.test(ua)) return new Set(['android']);
  if (/Windows/i.test(ua)) return new Set(['win11', 'win10']);
  if (/Macintosh|Mac OS/i.test(ua)) return new Set(['mac']);
  if (/Linux|X11/i.test(ua)) return new Set(['linux']);
  return new Set(['win11']);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Texto com **negrito**, montado sem innerHTML. */
function richText(target: HTMLElement, text: string): void {
  text.split('**').forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 1) target.appendChild(el('b', undefined, part));
    else target.appendChild(document.createTextNode(part));
  });
}

export function mountMotionHelp(): void {
  const open = defaultOpen();

  // botão fixo, discreto
  const trigger = el('button', 'motion-help__trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.append(el('span', 'motion-help__q', '?'), el('span', undefined, 'A imagem está parada?'));

  // popup
  const dialog = el('dialog', 'motion-help');
  dialog.setAttribute('aria-labelledby', 'motion-help-title');

  const card = el('div', 'motion-help__card');
  const close = el('button', 'motion-help__close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Fechar');
  close.textContent = '×';

  const title = el('h2', undefined, 'Ligue as animações para ver a VYBE em movimento');
  title.id = 'motion-help-title';

  const intro = el('p');
  richText(
    intro,
    'Seu computador ou celular está com as **animações desligadas**, então o site mostra só a imagem final, parada. ' +
      'Leva menos de 1 minuto para ligar. Escolha o seu sistema abaixo:',
  );

  card.append(close, title, intro);

  for (const g of GUIDES) {
    const d = el('details');
    if (open.has(g.id)) d.open = true;
    d.appendChild(el('summary', undefined, g.title));
    const ol = el('ol');
    for (const s of g.steps) {
      const li = el('li');
      richText(li, s);
      ol.appendChild(li);
    }
    d.appendChild(ol);
    card.appendChild(d);
  }

  const note = el('p', 'motion-help__small');
  richText(note, 'Depois de ligar, atualize a página: **F5** (ou **Ctrl+R**) no computador, ou puxe para baixo no celular.');
  const reload = el('button', 'motion-help__btn', 'Já ativei, atualizar a página');
  reload.type = 'button';
  reload.addEventListener('click', () => window.location.reload());
  card.append(note, reload);
  dialog.appendChild(card);

  // abrir / fechar (<dialog> nativo: prende o foco e fecha com Esc)
  const show = (): void => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };
  const hide = (): void => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };
  trigger.addEventListener('click', show);
  close.addEventListener('click', hide);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) hide(); // clique no fundo escuro
  });
  dialog.addEventListener('close', () => {
    trigger.focus();
  });

  document.body.append(trigger, dialog);
}