import { FLAVORS, type FlavorId } from '../config';
import { STORIES } from '../data/stories';

/**
 * Cartão da vibe: uma imagem 1080 x 1920 (formato de stories) com a lata do sabor, "Minha vybe é <sabor>" e uma frase de tarefa do dia a dia (sorteada), com o @ da marca.
 * Desenhado em canvas a partir dos arquivos do site (rótulo, ícone da fruta e logo). Abre numa janelinha com Compartilhar/Baixar.
 */

const W = 1080;
const H = 1920;
const HANDLE = '@vybe_energ';

const load = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Não carregou: ${src}`));
    img.src = src;
  });

function roundedBottomRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + h - r);
  g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h);
  g.arcTo(x, y + h, x, y + h - r, r);
  g.closePath();
}

/** Texto centralizado, diminuindo a fonte até caber em `maxW`. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, weight: number, size: number, maxW: number): void {
  let s = size;
  g.font = `${weight} ${s}px Poppins, system-ui, sans-serif`;
  while (g.measureText(text).width > maxW && s > 40) {
    s -= 4;
    g.font = `${weight} ${s}px Poppins, system-ui, sans-serif`;
  }
  g.fillText(text, x, y);
}

/** Texto com espaço entre as letras (centralizado em x). Não depende de `letterSpacing`, que nem todo navegador tem. */
function spaced(g: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number): void {
  const widths = [...text].map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const align = g.textAlign;
  g.textAlign = 'left';
  let cx = x - total / 2;
  [...text].forEach((ch, i) => {
    g.fillText(ch, cx, y);
    cx += widths[i] + gap;
  });
  g.textAlign = align;
}

/** Quebra em até duas linhas equilibradas (sem palavra solta na segunda); se não couber em `maxW`, diminui a fonte. */
function wrapLines(g: CanvasRenderingContext2D, text: string, weight: number, size: number, maxW: number): { lines: string[]; size: number } {
  const words = text.split(' ');
  for (let s = size; s >= 36; s -= 2) {
    g.font = `${weight} ${s}px Poppins, system-ui, sans-serif`;
    const whole = g.measureText(text).width;
    if (whole <= maxW) return { lines: [text], size: s };
    let best: string[] | null = null;
    let bestW = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(' ');
      const l2 = words.slice(i).join(' ');
      const w = Math.max(g.measureText(l1).width, g.measureText(l2).width);
      if (w < bestW) {
        bestW = w;
        best = [l1, l2];
      }
    }
    if (best && bestW <= maxW) return { lines: best, size: s };
  }
  return { lines: [text], size: 36 };
}

/** Uma das frases de tarefa do dia a dia do sabor (sorteada; `not` evita repetir a anterior). */
export function pickDaily(id: FlavorId, not?: string): string {
  const all = STORIES[id].daily;
  const pool = all.length > 1 ? all.filter((l) => l !== not) : all;
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function makeVibeCard(id: FlavorId, line: string = pickDaily(id)): Promise<Blob> {
  const flavor = FLAVORS[id];
  const story = STORIES[id];
  const t = story.theme;
  const base = import.meta.env.BASE_URL;
  const [label, icon, logo] = await Promise.all([load(flavor.label), load(flavor.icon), load(`${base}vybe-logo.svg`)]);
  try {
    await Promise.all([document.fonts.load('700 120px Poppins'), document.fonts.load('500 60px Poppins')]);
  } catch {
    /* sem a fonte, usa a do sistema */
  }

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D indisponível');
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';

  // fundo: degradê do tema + brilho no alto
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, t.bg1);
  bg.addColorStop(1, t.bg2);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 520, 0, W / 2, 520, 760);
  glow.addColorStop(0, 'rgba(255,255,255,0.65)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  // frutas gigantes, bem clarinhas, nos cantos
  const ghost = (x: number, y: number, size: number, rot: number, a: number): void => {
    g.save();
    g.globalAlpha = a;
    g.translate(x, y);
    g.rotate((rot * Math.PI) / 180);
    g.drawImage(icon, -size / 2, -size / 2, size, size);
    g.restore();
  };
  ghost(900, 260, 720, 20, 0.16);
  ghost(110, 1500, 640, -16, 0.16);

  // logo na cor do tema
  const lw = 560;
  const lh = (lw * 1000) / 3795;
  const tint = document.createElement('canvas');
  tint.width = lw;
  tint.height = Math.ceil(lh);
  const tg = tint.getContext('2d');
  if (tg) {
    tg.drawImage(logo, 0, 0, lw, lh);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = t.ink;
    tg.fillRect(0, 0, lw, lh);
    g.drawImage(tint, (W - lw) / 2, 120);
  }

  // "MINHA VYBE É" (pequeno, espaçado) + nome do sabor
  g.fillStyle = t.text;
  g.globalAlpha = 0.78;
  g.font = '500 40px Poppins, system-ui, sans-serif';
  spaced(g, 'MINHA VYBE É', W / 2, 438, 12);
  g.globalAlpha = 1;
  g.fillStyle = t.ink;
  fitText(g, flavor.name, W / 2, 620, 700, 190, 900);

  // a lata: rótulo de frente, ombro creme e tampa de alumínio
  const cx = W / 2;
  const bw = 400;
  const bx = cx - bw / 2;
  const top = 840;
  const bh = 760;
  const bottom = top + bh;
  g.save();
  g.fillStyle = 'rgba(70,45,20,0.20)';
  g.filter = 'blur(14px)';
  g.beginPath();
  g.ellipse(cx, bottom + 14, 260, 34, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  g.save();
  roundedBottomRect(g, bx, top, bw, bh, 46);
  g.clip();
  const sw = label.naturalWidth * 0.32; // a frente do rótulo planificado
  const sx = label.naturalWidth * 0.34;
  g.drawImage(label, sx, 0, sw, label.naturalHeight, bx, top, bw, bh);
  const shade = g.createLinearGradient(bx, 0, bx + bw, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.38)');
  shade.addColorStop(0.12, 'rgba(0,0,0,0)');
  shade.addColorStop(0.3, 'rgba(255,255,255,0.26)');
  shade.addColorStop(0.4, 'rgba(255,255,255,0)');
  shade.addColorStop(0.78, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.42)');
  g.fillStyle = shade;
  g.fillRect(bx, top, bw, bh);
  g.restore();

  const shoulder = g.createLinearGradient(bx, 0, bx + bw, 0);
  shoulder.addColorStop(0, '#E9D6BB');
  shoulder.addColorStop(0.35, '#FFF3E2');
  shoulder.addColorStop(0.62, '#FFF9F0');
  shoulder.addColorStop(1, '#E4CFB2');
  g.fillStyle = shoulder;
  g.beginPath();
  g.moveTo(bx, top + 1);
  g.bezierCurveTo(bx, top - 60, bx + 38, top - 100, cx - 160, top - 130);
  g.lineTo(cx + 160, top - 130);
  g.bezierCurveTo(bx + bw - 38, top - 100, bx + bw, top - 60, bx + bw, top + 1);
  g.closePath();
  g.fill();

  const ry = top - 132;
  g.fillStyle = '#C9CFD3';
  g.beginPath();
  g.ellipse(cx, ry, 170, 34, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#E9EDEF';
  g.beginPath();
  g.ellipse(cx, ry - 3, 160, 29, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#D8DDE0';
  g.strokeStyle = '#BFC6CA';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(cx, ry - 1, 120, 19, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#F4F6F7';
  g.beginPath();
  g.ellipse(cx, ry + 10, 36, 22, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#C9CFD3';
  g.beginPath();
  g.ellipse(cx, ry + 14, 15, 8, 0, 0, Math.PI * 2);
  g.fill();

  // frutinhas em volta da lata
  const spots: [number, number, number, number][] = [
    [210, 940, 120, -18],
    [880, 1010, 140, 16],
    [190, 1330, 104, 12],
    [900, 1400, 124, -14],
    [250, 770, 92, 10],
    [830, 790, 104, -8],
  ];
  for (const [x, y, s, r] of spots) ghost(x, y, s, r, 0.95);

  // traço fino com um pontinho, a frase do dia a dia (continua o "Minha vybe é <sabor> …") e o @ da marca
  g.strokeStyle = t.ink;
  g.fillStyle = t.ink;
  g.globalAlpha = 0.55;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(W / 2 - 150, 1668);
  g.lineTo(W / 2 - 22, 1668);
  g.moveTo(W / 2 + 22, 1668);
  g.lineTo(W / 2 + 150, 1668);
  g.stroke();
  g.beginPath();
  g.arc(W / 2, 1668, 6, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;

  g.fillStyle = t.ink;
  const { lines, size } = wrapLines(g, line, 600, 56, 840);
  g.font = `600 ${size}px Poppins, system-ui, sans-serif`;
  const lh2 = Math.round(size * 1.3);
  lines.forEach((ln, i) => g.fillText(ln, W / 2, 1740 + i * lh2));
  g.fillStyle = t.text;
  g.globalAlpha = 0.7;
  g.font = '500 34px Poppins, system-ui, sans-serif';
  spaced(g, HANDLE, W / 2, 1884, 5);
  g.globalAlpha = 1;

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Não gerou a imagem'))), 'image/png'));
}

/** Janelinha com o cartão pronto, o botão de compartilhar (celular) ou baixar, e fechar. */
export async function openVibeCard(id: FlavorId, opener: HTMLElement | null): Promise<void> {
  const line = pickDaily(id);
  const blob = await makeVibeCard(id, line);
  const url = URL.createObjectURL(blob);
  const file = new File([blob], `vybe-${id}.png`, { type: 'image/png' });
  const flavor = FLAVORS[id];

  const wrap = document.createElement('div');
  wrap.className = 'vcard';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', `Cartão da vibe: ${flavor.name}`);
  const box = document.createElement('div');
  box.className = 'vcard__box';
  const img = document.createElement('img');
  img.className = 'vcard__img';
  img.src = url;
  img.alt = `Minha vybe é ${flavor.name} ${line}`;
  const row = document.createElement('div');
  row.className = 'vcard__row';

  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const primary = document.createElement('button');
  primary.type = 'button';
  primary.className = 'vcard__btn vcard__btn--main';
  primary.textContent = canShare ? 'Compartilhar' : 'Baixar imagem';
  primary.addEventListener('click', () => {
    if (canShare) {
      navigator.share({ files: [file], title: 'VYBE', text: `Minha vybe é ${flavor.name} ${line} ${HANDLE}` }).catch(() => undefined);
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `vybe-${id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'vcard__btn';
  close.textContent = 'Fechar';

  const shut = (): void => {
    document.removeEventListener('keydown', onKey, true);
    wrap.remove();
    URL.revokeObjectURL(url);
    opener?.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      shut();
    }
  };
  close.addEventListener('click', shut);
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) shut();
  });
  document.addEventListener('keydown', onKey, true);

  row.append(primary, close);
  box.append(img, row);
  wrap.appendChild(box);
  document.body.appendChild(wrap);
  primary.focus({ preventScroll: true });
}