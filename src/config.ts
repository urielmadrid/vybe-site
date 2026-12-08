// Configuração central da VYBE. Ajuste cores, tempos e proporções AQUI.
// Valores de cor medidos na foto do post; trocar pelos oficiais quando houver (ver DESIGN_SYSTEM.md).

const BASE = import.meta.env.BASE_URL;

export const BRAND = {
  cream: '#F9D5B2',
  white: '#FFFFFF',
} as const;

/**
 * Tema de cores por sabor: o fundo é a cor da lata em tom bem clarinho (estilo "creme da marca").
 * Laranja = valores aprovados (opção B). Verde e Framboesa seguem a mesma receita (mesma luminosidade).
 */
export interface Theme {
  skyTop: string; // topo do fundo
  skyBottom: string; // horizonte
  floorFar: string; // água ao longe
  floorNear: string; // água perto da câmera
  ink: string; // textos (frase, dica de rolagem): versão escura da cor do sabor
  drop: string; // cor das gotas do splash
  shadow: string; // "r, g, b" da sombra de contato e do logo
}

export const THEMES = {
  laranja: {
    skyTop: '#FBE9D4', skyBottom: '#F9D5B2', floorFar: '#FBE3C8', floorNear: '#F1C294',
    ink: '#C24A00', drop: '#F6995A', shadow: '150, 80, 20',
  },
  verde: {
    skyTop: '#E9F5E8', skyBottom: '#C9E9C4', floorFar: '#DEEFDC', floorNear: '#B6DDB0',
    ink: '#208A0F', drop: '#70DD5F', shadow: '30, 100, 25',
  },
  framboesa: {
    skyTop: '#FAE3E4', skyBottom: '#F8CBCD', floorFar: '#F6D5D6', floorNear: '#F0B0B2',
    ink: '#BF181D', drop: '#DD5F63', shadow: '150, 40, 50',
  },
  // fundo da fileira final (as 3 latas juntas): o creme da marca, igual ao Laranja aprovado
  neutral: {
    skyTop: '#FBE9D4', skyBottom: '#F9D5B2', floorFar: '#FBE3C8', floorNear: '#F1C294',
    ink: '#C24A00', drop: '#F6995A', shadow: '150, 80, 20',
  },
} as const satisfies Record<string, Theme>;

/**
 * Chamada para a Nexa (botão do menu). Enquanto `link` estiver vazio o botão não aparece.
 * '#nexa' rola até a seção "Quer um site assim?" (contatos e formulário); um endereço completo abre em outra aba.
 */
export const NEXA = {
  label: 'Fale com a Nexa',
  link: '#nexa' as string,
};

/** Evento disparado quando a entrada termina (ou de imediato no modo sem animação); o menu aparece nele. */
export const INTRO_DONE_EVENT = 'vybe:intro-done';

export const FINAL_TEXT = {
  title: 'Escolha o seu ritmo.',
  sub: 'Pick your vibe.',
} as const;

export interface Flavor {
  id: string;
  name: string;
  color: string;
  line: string; // frase curta do sabor (legenda e fileira final)
  label: string; // textura do rótulo planificado
  icon: string; // ícone que sai no splash
}

export const FLAVORS = {
  laranja: {
    id: 'laranja',
    name: 'Laranja',
    line: 'Bate forte.',
    color: '#F65A0A',
    label: `${BASE}textures/label-laranja.webp`,
    icon: `${BASE}icons/fruit-laranja.png`,
  },
  verde: {
    id: 'verde',
    name: 'Maçã Verde',
    line: 'Sai da água pronta.',
    color: '#1FA012',
    label: `${BASE}textures/label-maca-verde.webp`,
    icon: `${BASE}icons/fruit-maca-verde.png`,
  },
  framboesa: {
    id: 'framboesa',
    name: 'Framboesa',
    line: 'Chega derrapando.',
    color: '#FB5A60',
    label: `${BASE}textures/label-framboesa.webp`,
    icon: `${BASE}icons/fruit-framboesa.png`,
  },
} as const satisfies Record<string, Flavor>;

export type FlavorId = keyof typeof FLAVORS;
export const HERO_FLAVOR: FlavorId = 'laranja';
/** Ordem dos sabores na rolagem (Framboesa entra aqui quando tiver textura e ícone). */
export const STORY: readonly FlavorId[] = ['laranja', 'verde', 'framboesa'];

// Geometria da lata (1 unidade = 100 mm; lata de 66 x 168 mm)
export const CAN = {
  radius: 0.33,
  wallHeight: 1.3,
  shoulderHeight: 0.17,
  neckRadius: 0.285,
  baseDrop: 0.11,
} as const;

export const CAN_BOTTOM_Y = -(CAN.wallHeight / 2) - CAN.baseDrop; // -0.76
export const CAN_TOP_Y = CAN.wallHeight / 2 + CAN.shoulderHeight; // 0.82
export const FLOOR_Y = CAN_BOTTOM_Y; // o chão (água) fica na base da lata

export const HERO = {
  camera: { fov: 28, distance: 7.8, height: 0.9, lookAtY: 0.05 },
  // posição inicial da lata antes de cair (fora da tela, no alto à direita)
  start: { x: 2.4, y: 7.2, rotX: -0.8, rotZ: 0.55 },
  timing: {
    logoIn: 0.0, // letras do logo entram
    fallStart: 0.55, // lata começa a cair
    fallDuration: 0.95,
    spins: 3, // voltas completas no eixo vertical durante a queda
  },
  hop: { height: 0.42, up: 0.22, down: 0.24 }, // quique depois do impacto
  tilt: { y: 0.35, x: 0.12 }, // inclinação seguindo o mouse
  splash: { droplets: 260, icons: 16 },
} as const;

/**
 * Rolagem. TODOS os números abaixo estão em "telas de rolagem" (1 = a altura da tela), contadas do topo.
 *  1) Laranja (entrada por tempo: cai e bate na água) → agacha e sai voando para cima.
 *  2) Maçã Verde: sai de dentro da água, pula, gira e pousa. Depois afunda de volta.
 *  3) Framboesa: derrapa pela água vindo da direita, freia no centro e levanta uma onda.
 */
export const STORY_SCROLL = {
  screens: 6.9, // duração total da rolagem da história
  smooth: 7, // suavização da rolagem (maior = mais colado ao dedo/roda)
  orange: { squat: 0.26, launch: 0.44, gone: 1.2 },
  theme1: { from: 0.52, to: 1.56 }, // fundo: Laranja → Maçã Verde
  green: {
    rise: 1.09, riseLen: 0.44, fallLen: 0.44, peak: 1.7, startY: -3.6,
    caption: { from: 1.92, to: 2.34 },
    exit: { squat: 3.0, squatLen: 0.2, sink: 3.2, sinkLen: 0.6, captionOut: { from: 3.0, to: 3.3 } },
  },
  theme2: { from: 3.2, to: 4.2 }, // fundo: Maçã Verde → Framboesa
  raspberry: {
    from: 3.5, len: 0.95, startX: 6.5, lean: 0.5, spins: 4, arriveX: 0.35,
    caption: { from: 4.35, to: 4.75 },
  },
  // 4) Fileira final: cada lata repete a SUA entrada e vai para o seu lugar (Laranja cai, Verde sai da água, Framboesa desliza)
  lineup: {
    slide: { from: 4.95, len: 0.6 }, // Framboesa desliza para a direita
    framCaptionOut: { from: 4.9, to: 5.1 },
    greenRise: 5.15, // Maçã Verde sai da água de novo (usa riseLen/fallLen/peak de `green`)
    orange: { from: 5.45, len: 0.75 }, // Laranja cai de novo
    theme: { from: 5.0, to: 6.0 }, // fundo volta ao creme da marca
    names: { from: 6.25, to: 6.6 }, // nomes embaixo das latas
  },
} as const;

/** Fileira final e interação (passar o mouse / tocar). */
export const LINEUP = {
  spacing: 2.0, // distância entre latas (unidades de cena); diminui sozinha em telas estreitas
  minSpacing: 0.8,
  spacingFactor: 0.62, // fração da meia-largura visível
  hover: {
    lift: 0.08, // sobe um pouco
    scale: 0.04,
    glow: 1, // força do brilho na lata (emissivo)
    halo: 0.65, // opacidade da aura na cor do sabor
    emitEvery: 0.13, // segundos entre ícones
    tapSeconds: 1.6, // no celular: quanto tempo dura o efeito depois do toque
  },
} as const;

/**
 * Lata escolhida na fileira final: ela vem para a frente e o painel com a história abre ao lado.
 * `PANEL` é compartilhado com o CSS (variáveis --fp-*, definidas em ui/flavorPanel.ts).
 */
export const PANEL = {
  maxWidth: 520, // largura do painel lateral (px), no máximo
  widthVw: 44, // ... ou esta % da largura da tela, o que for menor
  margin: 16, // distância do painel às bordas (px)
  sheetMaxHeight: 480, // celular: altura máxima do painel de baixo (px)
  sheetVh: 54, // ... ou esta % da altura, o que for menor
  sheetBreak: 720, // largura até a qual vira painel de baixo; também em telas mais altas que largas (proporção < 0,9)
} as const;

export const FOCUS = {
  frontZ: 0.9, // quanto a lata escolhida avança para a câmera (unidades de cena)
  backZ: 1.1, // quanto as outras recuam
  scaleUp: 0.06, // a escolhida cresce um pouco
  scaleDown: 0.16, // as outras encolhem
  spread: 0.22, // as outras se afastam um pouco mais
  seconds: 0.95, // duração da troca
  mascotDelay: 0.55, // os bonequinhos entram depois que a lata chega
  crewScale: 1.6, // largura do grupo de bonequinhos em relação à largura da tampa
} as const;

/**
 * Efeitos da lata escolhida (tudo ajustável aqui):
 *  - burst: confete de frutinhas ao escolher a lata (delay = fração da duração da troca; speed em px/s)
 *  - look: as frutinhas se inclinam para o cursor (maxDeg = inclinação máxima; stretch = esticar/achatar; follow = suavização)
 *  - spin: girar a lata arrastando (perPx = radianos por pixel; friction = freio da inércia; hold = segundos até voltar de frente)
 *  - tint: a cor da página muda para a do sabor escolhido (segundos)
 *  - pop: abrir a lata clicando na tampa (argola, névoa e confete)
 *  - wipe: limpar a condensação arrastando; gyro: inclinar o aparelho; vibrate: vibração no celular
 */
export const EFFECTS = {
  burst: { count: 26, countMobile: 16, delay: 0.55, seconds: 1.15, speed: 560, gravity: 1250, iconShare: 0.32 },
  look: { maxDeg: 9, stretch: 0.05, follow: 7 },
  spin: { perPx: 0.011, friction: 2.2, hold: 1.8, returnRate: 3, maxVel: 16 },
  tint: { seconds: 0.9 },
  /** Abrir a lata (clique na tampa): confete maior (múltiplo do normal), névoa fria (bolhas, segundos) */
  pop: { burstAmount: 1.5, mistCount: 11, mistSeconds: 1.4, tabSeconds: 0.22 },
  /** Limpar a condensação arrastando na lata escolhida (enabled: false desliga; brush = raio do dedo na textura 512 px; fadeSeconds = a névoa volta) */
  wipe: { enabled: true, brush: 20, fadeSeconds: 1.4 },
  /** Inclinar o aparelho move as latas (range = graus de inclinação até o máximo; drift = quanto a posição de repouso acompanha a mão) */
  gyro: { range: 24, drift: 0.01 },
  /** Vibração curta no celular ao estalar a lata (ms) */
  vibrate: { pop: [16, 50, 10], select: [8] },
} as const;