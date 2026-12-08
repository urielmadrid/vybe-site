import * as THREE from 'three';
import gsap from 'gsap';
import { CAN, CAN_TOP_Y, EFFECTS, FLAVORS, FLOOR_Y, FOCUS, HERO, INTRO_DONE_EVENT, LINEUP, PANEL, STORY, STORY_SCROLL, THEMES, type FlavorId, type Theme } from '../config';
import { createCrew2D, type Crew2D } from '../ui/crew2d';
import { Cursor, type CursorMode } from '../ui/cursor';
import { FlavorPanel } from '../ui/flavorPanel';
import { ProgressCan, PROGRESS_FINAL } from '../ui/progressCan';
import { FruitBurst } from '../ui/fruitBurst';
import { HeroUI } from '../ui/heroUi';
import { createCondensationTextures, type CondensationTextures } from './condensation';
import { createCan, type CanModel } from './createCan';
import { FruitFloat } from './fruitFloat';
import { IconEmitter } from './iconEmitter';
import { Splash } from './splash';
import { createStudioEnvironment, type StudioEnvironment } from './studioEnv';
import { mixTheme } from './themeMix';
import { createWater, type Water } from './water';

interface CanState {
  x: number;
  y: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  squash: number;
}

/** Cada lata em cena: `s` = movimento de entrada (tempo), `o` = movimento da rolagem. Os dois se somam. */
interface Actor {
  id: FlavorId;
  model: CanModel;
  s: CanState;
  o: CanState & { settle: number }; // settle: 1 = pode flutuar e seguir o mouse; 0 = em movimento
  zone: -1 | 0 | 1; // -1 = abaixo da água, 0 = apoiada, 1 = no ar
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  phase: number;
  skid: boolean; // entra derrapando pela água (deixa rastro e freia com splash)
  lastWakeX: number;
  prevX: number;
  row: number; // posição na fileira final: -1, 0, 1 (vezes o espaçamento)
  hover: number; // 0 a 1, suavizado
  pulse: number; // no celular: o efeito vale até este instante (s)
  emitT: number;
  rippleT: number;
  emitter: IconEmitter;
  halo: THREE.Sprite;
  sel: number; // 0 a 1: quanto esta lata é a escolhida (vem para a frente)
  crew: Crew2D; // frutinhas 2D sobre a tampa (camada de HTML)
  spin: number; // giro extra (rad) feito pelo arrastar, só na lata escolhida
  spinVel: number; // inércia do giro (rad/s)
  spinIdle: number; // segundos parada depois do giro (depois volta de frente)
  tab: number; // argola da tampa: 0 = fechada, 1 = estalada
  floats: FruitFloat; // frutas boiando na água em volta (aparecem quando esta lata é a escolhida)
}

const TAU = Math.PI * 2;

const zero = (): CanState => ({ x: 0, y: 0, rotX: 0, rotY: 0, rotZ: 0, squash: 0 });
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const zoneOf = (y: number): -1 | 0 | 1 => (y < -0.03 ? -1 : y > 0.03 ? 1 : 0);

/** Sombra de contato sob a lata (gradiente radial desenhado em canvas). */
function makeShadowTexture(rgb: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D indisponível');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${rgb},0.85)`);
  grad.addColorStop(0.55, `rgba(${rgb},0.3)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Aura redonda e suave (branca; a cor do sabor vem do material). */
function makeHaloTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D indisponível');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Hero + história de rolagem.
 *  - Entrada (por tempo): Laranja cai girando, bate na água, solta splash e ícones.
 *  - Rolagem (controlada pelo dedo/roda): Laranja agacha e sai voando; o fundo troca de cor; Maçã Verde sai de
 *    dentro da água, pula e cai com outro splash.
 * Tudo de 3D vive aqui; o HTML (logo, frase, nome do sabor, flash) fica em HeroUI.
 */
export class Hero {
  private readonly root: HTMLElement;
  private readonly storyEl: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly ui: HeroUI;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly isMobile = window.matchMedia('(max-width: 768px)').matches;

  private renderer!: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly camBase = new THREE.Vector3();
  private readonly camTarget = new THREE.Vector3(0, HERO.camera.lookAtY, 0);
  private readonly shake = { x: 0, y: 0 };

  private theme: Theme = THEMES[STORY[0]];
  private readonly themePath: Theme[] = [...STORY.map((id) => THEMES[id]), THEMES.neutral];
  private readonly themeMix = { v: 0 }; // posição no caminho de temas: 0 = 1º sabor, 1 = 2º, 2 = 3º, 3 = creme final
  private lastMix = -1;
  private actors: Actor[] = [];
  private cond!: CondensationTextures;
  private studio!: StudioEnvironment;
  private water!: Water;
  private splash!: Splash;
  private splashIcon: FlavorId | null = null;
  private readonly icons = new Map<FlavorId, THREE.Texture>();
  private shadowTex!: THREE.CanvasTexture;
  private textures: THREE.Texture[] = [];

  private readonly lineup = { v: 0 }; // 0 = latas no lugar da história, 1 = fileira final
  private spacing: number = LINEUP.spacing;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ptrClient = { x: 0, y: 0, valid: false };
  private haloTex!: THREE.CanvasTexture;
  private readonly idle = { v: 0 }; // 0 = Laranja ainda caindo, 1 = em repouso (liga flutuação e mouse)
  private timeline: gsap.core.Timeline | null = null;
  private story: gsap.core.Timeline | null = null;
  private introDone = false;
  private ps = 0; // progresso de rolagem suavizado (0 a 1)
  private lastP = -1;

  // lata escolhida (painel com a história)
  private selected: Actor | null = null;
  private readonly focus = { v: 0 }; // 0 = fileira normal, 1 = lata escolhida em destaque
  private layout = { sheet: false, zoom: 1, sx: 0, sy: 0, free: 0 };
  private readonly probe = new THREE.PerspectiveCamera(HERO.camera.fov, 1, 0.1, 100);
  private hasViewOffset = false;
  private lastLift = '';
  private readonly panel: FlavorPanel;
  private down = { x: 0, y: 0, t: 0, ok: false };
  private readonly drag = { on: false, startX: 0, lastX: 0, lastT: 0, vel: 0, moved: false, id: -1, pu: -1, pv: -1 };
  private spinHinted = false; // a dica "Arraste para girar" some depois do primeiro arrastar
  private spinHintEl: HTMLElement | null = null;
  private fruits!: FruitBurst; // confete de frutinhas (2D)
  private burstCall: { kill(): unknown } | null = null;
  private ptrKnown = false;
  private deepLinkId: FlavorId | null = null;
  private readonly wiped = new Set<Actor>(); // latas com condensação limpa pelo arrastar (a névoa volta quando fecham)
  private readonly lid = { x: 0, y: 0, w: 0, ry: 0 }; // tampa da lata escolhida na tela (px; w e ry = raios), atualizada a cada quadro
  private cursor: Cursor | null = null; // cursor personalizado (só com mouse)
  private pcan: ProgressCan | null = null; // lata de progresso na lateral
  private lastPointerType = 'mouse';
  private readonly gyro = { on: false, base: null as { b: number; g: number } | null };
  private gyroBtn: HTMLButtonElement | null = null;

  // teclado: um botão invisível sobre cada lata (Tab entre elas, Enter escolhe/estala, setas giram)
  private keysEl: HTMLElement | null = null;
  private readonly keyBtns = new Map<Actor, HTMLButtonElement>();
  private keyFocus: Actor | null = null;
  private keysLive = false;

  // dica "Clique numa lata": aparece na fileira final até a pessoa descobrir (passar o mouse, tocar, focar ou escolher)
  private tapHintEl: HTMLElement | null = null;
  private tapHinted = false;
  private tapReadyAt = 0;

  /** Quem monta a tela de abertura liga estes dois: nível de carregamento (0 a 1) e "pode começar" (espera o tempo mínimo da abertura). */
  onProgress: ((p: number) => void) | null = null;
  onReady: (() => Promise<void>) | null = null;
  private ptrOnStage = false;
  private hoverOver: Actor | null = null;

  // cor da página acompanhando o sabor escolhido
  private readonly tint = { v: 0 };
  private tintActive = false;
  private tintA: Theme = THEMES.neutral;
  private tintB: Theme = THEMES.neutral;

  private readonly ptr = { x: 0, y: 0 };
  private readonly ptrTarget = { x: 0, y: 0 };
  private time = 0;
  private last = 0;
  private raf = 0;
  private visible = true;
  private ready = false;
  private resizeObserver: ResizeObserver | null = null;
  private intersection: IntersectionObserver | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    const stage = root.querySelector<HTMLElement>('#stage');
    const story = root.closest<HTMLElement>('#story');
    if (!stage || !story) throw new Error('Elementos #stage / #story não encontrados');
    this.stage = stage;
    this.storyEl = story;
    this.ui = new HeroUI(root);
    this.camera = new THREE.PerspectiveCamera(HERO.camera.fov, 1, 0.1, 100);
    this.panel = new FlavorPanel({ onClose: () => this.deselect() });
    this.fruits = new FruitBurst(root);
    if (!this.reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) this.cursor = new Cursor();
    if (!this.reduced) this.pcan = new ProgressCan();
    this.setupGyroButton();
    const tap = document.createElement('div');
    tap.className = 'hero__tap-hint';
    tap.setAttribute('aria-hidden', 'true');
    tap.textContent = window.matchMedia('(pointer: coarse)').matches ? 'Toque numa lata' : 'Clique numa lata';
    root.appendChild(tap);
    this.tapHintEl = tap;
    if (!this.reduced) {
      const hint = document.createElement('div');
      hint.className = 'hero__spin-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '↔ Arraste para girar · toque na tampa';
      root.appendChild(hint);
      this.spinHintEl = hint;
    }
  }

  async start(): Promise<void> {
    this.storyEl.style.setProperty('--story-screens', String(STORY_SCROLL.screens));
    this.applyCssTheme(this.theme);
    this.setupRenderer();

    const loader = new THREE.TextureLoader();
    let loaded8 = 0;
    const loaded = await Promise.all(
      STORY.map(async (id) => {
        const f = FLAVORS[id];
        const bump = <T>(t: T): T => {
          loaded8 += 1;
          this.onProgress?.(Math.min(0.85, (loaded8 / (STORY.length * 2)) * 0.85));
          return t;
        };
        const [label, icon] = await Promise.all([loader.loadAsync(f.label).then(bump), loader.loadAsync(f.icon).then(bump)]);
        return { id, label, icon };
      }),
    );
    for (const l of loaded) {
      this.textures.push(l.label, l.icon);
      this.icons.set(l.id, l.icon);
    }

    this.setupScene(loaded);
    this.buildStory();
    this.bindEvents();
    this.resize();
    this.root.classList.add('is-ready');
    this.renderer.compile(this.scene, this.camera); // compila os shaders agora, escondido atrás da tela de abertura
    this.onProgress?.(0.95);
    await this.onReady?.();
    this.deepLinkId = this.flavorFromHash();

    if (this.reduced) {
      this.showStatic();
      this.applyDeepLink();
    } else if (this.deepLinkId) {
      this.startAtLineup(); // link direto (#laranja): pula a abertura e já cai na fileira final com o painel aberto
    } else {
      history.scrollRestoration = 'manual'; // sempre começa no topo, para a entrada tocar inteira
      window.scrollTo(0, 0);
      this.play();
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  /** Rola (suave) até a fileira final com os 3 sabores; usado pelo item "Sabores" do menu. */
  goToLineup(): void {
    const rect = this.storyEl.getBoundingClientRect();
    const track = Math.max(1, rect.height - window.innerHeight);
    const p = clamp01((STORY_SCROLL.lineup.names.to + 0.1) / STORY_SCROLL.screens);
    window.scrollTo({ top: window.scrollY + rect.top + track * p, behavior: 'smooth' });
  }

  /** Sabor pedido na barra de endereço (#laranja, #verde ou #framboesa), ou null. */
  private flavorFromHash(): FlavorId | null {
    const h = decodeURIComponent(location.hash.replace('#', '')).toLowerCase().replace(/[^a-z]/g, '');
    if (h === 'laranja') return 'laranja';
    if (h === 'verde' || h === 'macaverde' || h === 'maca') return 'verde';
    if (h === 'framboesa') return 'framboesa';
    return null;
  }

  private setHash(id: FlavorId | null): void {
    try {
      const url = location.pathname + location.search + (id ? `#${id}` : '');
      history.replaceState(null, '', url);
    } catch {
      /* alguns navegadores (arquivo local) não deixam mudar o endereço */
    }
  }

  /** Escolhe a lata do link direto, se houver. */
  private applyDeepLink(): void {
    const id = this.deepLinkId;
    this.deepLinkId = null;
    if (!id) return;
    const a = this.actors.find((o) => o.id === id);
    if (a && this.interactive()) this.select(a);
  }

  /** Abre a página direto na fileira final (sem a abertura), em silêncio: sem splash nem pulos. */
  private startAtLineup(): void {
    history.scrollRestoration = 'manual';
    this.timeline?.kill();
    this.ui.showFinal();
    this.idle.v = 1;
    this.introDone = true;
    const rect = this.storyEl.getBoundingClientRect();
    const track = Math.max(1, rect.height - window.innerHeight);
    const p = clamp01((STORY_SCROLL.lineup.names.to + 0.1) / STORY_SCROLL.screens);
    window.scrollTo(0, window.scrollY + rect.top + track * p);
    this.ps = this.currentScroll();
    this.lastP = -1;
    this.story?.time(this.ps, false);
    this.lastMix = -1;
    this.applyThemeMix();
    this.root.classList.add('is-scrolled');
    for (const a of this.actors) {
      a.zone = zoneOf(a.s.y + a.o.y); // sem splashes por "chegar" de repente
      a.prevX = this.xOf(a);
      a.lastWakeX = 99;
    }
    this.lockScroll(false);
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
    requestAnimationFrame(() => this.applyDeepLink());
  }

  /** O endereço mudou à mão (ou voltou/avançou): acompanha. */
  private readonly onHash = (): void => {
    const id = this.flavorFromHash();
    if (!this.interactive()) return;
    if (!id) {
      if (this.selected) this.deselect();
      return;
    }
    const a = this.actors.find((o) => o.id === id);
    if (a && a !== this.selected) this.select(a);
  };

  /** Repete a animação de entrada (atalho: tecla R). */
  replay(): void {
    if (!this.ready || this.reduced || this.selected) return;
    window.scrollTo(0, 0);
    this.ps = 0;
    this.lastP = -1;
    this.story?.time(0, false);
    this.applyThemeMix();
    this.play();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.timeline?.kill();
    this.story?.kill();
    this.lockScroll(false);
    for (const a of this.actors) a.crew.dispose();
    this.resizeObserver?.disconnect();
    this.intersection?.disconnect();
    this.burstCall?.kill();
    gsap.killTweensOf(this.tint);
    this.fruits.dispose();
    this.cursor?.dispose();
    this.pcan?.dispose();
    this.gyroBtn?.remove();
    window.removeEventListener('deviceorientation', this.onOrient, true);
    window.removeEventListener('hashchange', this.onHash);
    document.documentElement.removeEventListener('mouseleave', this.onLeave);
    for (const a of this.actors) {
      this.scene.remove(a.floats.group);
      a.floats.dispose();
    }
    this.spinHintEl?.remove();
    this.tapHintEl?.remove();
    this.keysEl?.remove();
    document.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('pointermove', this.onPointer);
    this.stage.removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.splash.dispose();
    this.water.dispose();
    for (const a of this.actors) {
      a.model.dispose();
      a.shadow.geometry.dispose();
      a.shadowMat.dispose();
      a.emitter.dispose();
      a.halo.material.dispose();
    }
    this.haloTex.dispose();
    this.cond.dispose();
    this.studio.dispose();
    this.shadowTex.dispose();
    this.textures.forEach((t) => t.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------------------------------------------------------------- montagem

  /** Joga as cores do tema nas variáveis CSS (fundo, textos, sombra do logo). */
  private applyCssTheme(t: Theme): void {
    const st = document.documentElement.style;
    st.setProperty('--sky-top', t.skyTop);
    st.setProperty('--sky-bottom', t.skyBottom);
    st.setProperty('--floor-far', t.floorFar);
    st.setProperty('--floor-near', t.floorNear);
    st.setProperty('--ink', t.ink);
    st.setProperty('--shadow-rgb', t.shadow);
  }

  /** Tema da história na posição atual da rolagem (sem o tom do sabor escolhido). */
  private baseTheme(): Theme {
    const path = this.themePath;
    const v = this.themeMix.v;
    const i = Math.min(Math.floor(v), path.length - 2);
    return mixTheme(path[i], path[i + 1], v - i);
  }

  /** Aplica a mistura de temas (fundo, textos, água) quando ela muda; com lata escolhida, mistura também o tom do sabor. */
  private applyThemeMix(): void {
    const key = this.themeMix.v + (this.tintActive ? 100 + this.tint.v : 0);
    if (key === this.lastMix) return;
    this.lastMix = key;
    this.theme = this.tintActive ? mixTheme(this.tintA, this.tintB, this.tint.v) : this.baseTheme();
    this.applyCssTheme(this.theme);
    this.water.setTheme(this.theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.theme.skyBottom);
  }

  /** A página passa (suave) para a cor de `to`; ao terminar de voltar, devolve o controle à rolagem. */
  private tintTo(to: Theme, backToScroll = false): void {
    this.tintA = this.theme;
    this.tintB = to;
    this.tint.v = 0;
    this.tintActive = true;
    gsap.killTweensOf(this.tint);
    const done = (): void => {
      if (!backToScroll || this.selected) return;
      this.tintActive = false;
      this.lastMix = -1;
      this.applyThemeMix();
    };
    if (this.reduced) {
      this.tint.v = 1;
      this.applyThemeMix();
      done();
      return;
    }
    gsap.to(this.tint, { v: 1, duration: EFFECTS.tint.seconds, ease: 'power2.inOut', onComplete: done });
  }

  private setupRenderer(): void {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; // preserva as cores da marca
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.localClippingEnabled = true; // corta a lata na superfície da água
    this.stage.appendChild(this.renderer.domElement);
  }

  private setupScene(loaded: { id: FlavorId; label: THREE.Texture; icon: THREE.Texture }[]): void {
    // estúdio de luz neutro (o mesmo para todos os sabores; as cores vêm do rótulo)
    this.studio = createStudioEnvironment(this.renderer, '#E6DDD2');
    this.scene.environment = this.studio.texture;
    this.scene.environmentIntensity = 0.9;

    const sun = new THREE.DirectionalLight(0xfff3e4, 1.6);
    sun.position.set(-3.5, 5.5, 4);
    const rim = new THREE.DirectionalLight(0xffffff, 1.0);
    rim.position.set(4, 2.5, -3);
    this.scene.add(sun, rim);

    this.water = createWater(this.theme);
    this.scene.add(this.water.mesh);

    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    this.cond = createCondensationTextures(this.isMobile ? 1280 : 2048, Math.min(8, aniso));
    this.shadowTex = makeShadowTexture('70, 55, 40');
    this.haloTex = makeHaloTexture();

    loaded.forEach((l, i) => {
      const model = createCan(l.label, aniso, this.cond);
      this.scene.add(model.group, model.mirror);

      const shadowMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, opacity: 0 });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = FLOOR_Y + 0.004;
      shadow.renderOrder = -1;
      this.scene.add(shadow);

      const emitter = new IconEmitter(l.icon);
      this.scene.add(emitter.group);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.haloTex, color: FLAVORS[l.id].color, transparent: true, opacity: 0, depthWrite: false }),
      );
      halo.scale.setScalar(3.4);
      halo.renderOrder = 4;
      this.scene.add(halo);

      const crew = createCrew2D(l.id, this.root);
      const floats = new FruitFloat(l.id);
      this.scene.add(floats.group);

      this.actors.push({
        id: l.id,
        model,
        s: zero(),
        o: { ...zero(), settle: i === 0 ? 1 : 0 },
        zone: 0,
        shadow,
        shadowMat,
        phase: i * 1.7,
        skid: l.id === 'framboesa',
        lastWakeX: 99,
        prevX: 99,
        row: i - 1,
        hover: 0,
        pulse: 0,
        emitT: 0,
        rippleT: 0,
        emitter,
        halo,
        sel: 0,
        crew,
        spin: 0,
        spinVel: 0,
        spinIdle: 0,
        tab: 0,
        floats,
      });
    });

    const splashCfg = this.isMobile
      ? { droplets: Math.round(HERO.splash.droplets * 0.6), icons: Math.round(HERO.splash.icons * 0.7) }
      : { droplets: HERO.splash.droplets, icons: HERO.splash.icons };
    const firstIcon = this.icons.get(STORY[0]);
    if (!firstIcon) throw new Error('Ícone do primeiro sabor não carregou');
    this.splash = new Splash(firstIcon, { ...splashCfg, tint: this.theme.drop });
    this.splashIcon = STORY[0];
    this.scene.add(this.splash.group);

    this.ready = true;
  }

  /**
   * Linha do tempo da rolagem (tempo = posição de rolagem, 0 a 1). Fica pausada: quem manda é a rolagem.
   * Os tempos vêm de STORY_SCROLL em "telas" e são convertidos para 0–1 aqui.
   */
  private buildStory(): void {
    const C = STORY_SCROLL;
    const tl = gsap.timeline({ paused: true });
    const T = (screens: number): number => screens / C.screens;
    const seg = (target: object, from: gsap.TweenVars, to: gsap.TweenVars, at: number, dur: number, ease = 'none'): void => {
      tl.fromTo(target, from, { ...to, duration: T(dur), ease, immediateRender: false }, T(at));
    };
    const actor = (id: FlavorId): Actor | undefined => this.actors.find((a) => a.id === id);
    const orange = actor('laranja');
    const green = actor('verde');
    const berry = actor('framboesa');

    // frase some para cima; fundo troca de cor (0 → 1 → 2)
    seg(this.ui.els.tagline, { '--exit': 0 }, { '--exit': 1 }, C.orange.squat - 0.05, 0.4, 'power2.in');
    seg(this.themeMix, { v: 0 }, { v: 1 }, C.theme1.from, C.theme1.to - C.theme1.from, 'power1.inOut');
    seg(this.themeMix, { v: 1 }, { v: 2 }, C.theme2.from, C.theme2.to - C.theme2.from, 'power1.inOut');

    // 1) Laranja: agacha, estica e voa para cima girando
    if (orange) {
      const L = orange.o;
      const { squat, launch, gone } = C.orange;
      seg(L, { settle: 1 }, { settle: 0 }, squat - 0.05, 0.13);
      seg(L, { squash: 0 }, { squash: 0.8 }, squat, launch - 0.03 - squat, 'power2.out');
      seg(L, { squash: 0.8 }, { squash: -0.5 }, launch - 0.03, 0.1, 'power2.inOut');
      seg(L, { squash: -0.5 }, { squash: 0 }, launch + 0.07, 0.2, 'power1.out');
      seg(L, { y: 0, x: 0, rotY: 0, rotZ: 0 }, { y: 9, x: -1.3, rotY: Math.PI * 4, rotZ: -0.6 }, launch, gone - launch, 'power2.in');
    }

    // 2) Maçã Verde: sai de dentro da água, sobe, desce e pousa de frente; depois afunda de volta
    if (green) {
      const V = green.o;
      const g = C.green;
      Object.assign(V, { x: 0.7, y: g.startY, rotX: -0.5, rotY: 0, rotZ: 0.35, squash: 0, settle: 0 });
      green.zone = zoneOf(g.startY); // começa debaixo d'água: sem splash na carga da página
      const riseEnd = g.rise + g.riseLen;
      const fallEnd = riseEnd + g.fallLen;
      seg(V, { y: g.startY }, { y: g.peak }, g.rise, g.riseLen, 'power2.out');
      seg(V, { y: g.peak }, { y: 0 }, riseEnd, g.fallLen, 'power2.in');
      seg(V, { rotY: 0 }, { rotY: Math.PI * 6 }, g.rise, fallEnd - g.rise, 'power1.out');
      seg(V, { x: 0.7, rotX: -0.5, rotZ: 0.35 }, { x: 0, rotX: 0, rotZ: 0 }, g.rise, fallEnd - g.rise, 'power1.inOut');
      seg(V, { settle: 0 }, { settle: 1 }, fallEnd, 0.2);
      const cap = this.ui.els.flavors.get('verde');
      if (cap) {
        seg(cap, { '--in': 0 }, { '--in': 1 }, g.caption.from, g.caption.to - g.caption.from, 'power2.out');
        seg(cap, { '--in': 1 }, { '--in': 0 }, g.exit.captionOut.from, g.exit.captionOut.to - g.exit.captionOut.from, 'power2.in');
      }
      // saída: amassa e mergulha girando (sem pular, para não confundir com o "pouso")
      const e = g.exit;
      seg(V, { settle: 1 }, { settle: 0 }, e.squat - 0.1, 0.1);
      seg(V, { squash: 0 }, { squash: 0.5 }, e.squat, e.squatLen, 'power2.out');
      seg(V, { squash: 0.5 }, { squash: 0 }, e.sink, 0.2, 'power1.out');
      seg(V, { y: 0 }, { y: g.startY }, e.sink, e.sinkLen, 'power2.in');
      seg(V, { rotY: Math.PI * 6 }, { rotY: Math.PI * 8 }, e.sink, e.sinkLen, 'power1.in');
    }

    // 3) Framboesa: derrapa pela água vindo da direita, girando, deitada para o lado; freia no centro
    if (berry) {
      const B = berry.o;
      const r = C.raspberry;
      Object.assign(B, { x: r.startX, y: 0, rotX: 0, rotY: 0, rotZ: r.lean, squash: 0, settle: 0 });
      seg(B, { x: r.startX }, { x: 0 }, r.from, r.len, 'power3.out');
      seg(B, { rotY: 0 }, { rotY: Math.PI * 2 * r.spins }, r.from, r.len, 'power2.out');
      seg(B, { rotZ: r.lean }, { rotZ: 0 }, r.from, r.len, 'power3.out');
      seg(B, { settle: 0 }, { settle: 1 }, r.from + r.len, 0.2);
      const cap = this.ui.els.flavors.get('framboesa');
      if (cap) seg(cap, { '--in': 0 }, { '--in': 1 }, r.caption.from, r.caption.to - r.caption.from, 'power2.out');
    }
    // 4) Fileira final: cada lata repete a sua entrada e vai para o seu lugar
    const Lu = C.lineup;
    seg(this.lineup, { v: 0 }, { v: 1 }, Lu.slide.from, Lu.slide.len, 'power2.inOut'); // Framboesa desliza; as outras vão para o lado
    if (berry) {
      seg(berry.o, { settle: 1 }, { settle: 0 }, Lu.slide.from - 0.1, 0.1);
      seg(berry.o, { settle: 0 }, { settle: 1 }, Lu.slide.from + Lu.slide.len, 0.2);
      const cap = this.ui.els.flavors.get('framboesa');
      if (cap) seg(cap, { '--in': 1 }, { '--in': 0 }, Lu.framCaptionOut.from, Lu.framCaptionOut.to - Lu.framCaptionOut.from, 'power2.in');
    }
    if (green) {
      const V = green.o;
      const g = C.green;
      const r0 = Lu.greenRise;
      const r1 = r0 + g.riseLen;
      const r2 = r1 + g.fallLen;
      seg(V, { y: g.startY }, { y: g.peak }, r0, g.riseLen, 'power2.out');
      seg(V, { y: g.peak }, { y: 0 }, r1, g.fallLen, 'power2.in');
      seg(V, { rotY: Math.PI * 8 }, { rotY: Math.PI * 14 }, r0, r2 - r0, 'power1.out');
      seg(V, { rotX: -0.5, rotZ: 0.35 }, { rotX: 0, rotZ: 0 }, r0, r2 - r0, 'power1.inOut');
      seg(V, { settle: 0 }, { settle: 1 }, r2, 0.2);
    }
    if (orange) {
      const L = orange.o;
      const o = Lu.orange;
      seg(L, { y: 9, x: -1.3, rotY: Math.PI * 4, rotZ: -0.6 }, { y: 0, x: 0, rotY: Math.PI * 10, rotZ: 0 }, o.from, o.len, 'power2.in');
      seg(L, { settle: 0 }, { settle: 1 }, o.from + o.len, 0.2);
    }
    seg(this.themeMix, { v: 2 }, { v: 3 }, Lu.theme.from, Lu.theme.to - Lu.theme.from, 'power1.inOut');
    seg(this.ui.els.names, { '--in': 0 }, { '--in': 1 }, Lu.names.from, Lu.names.to - Lu.names.from, 'power2.out');
    seg(this.ui.els.final, { '--in': 0 }, { '--in': 1 }, Lu.names.from, Lu.names.to - Lu.names.from, 'power2.out');
    tl.set({}, {}, 1); // a linha do tempo dura exatamente 1
    this.story = tl;
  }

  private bindEvents(): void {
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.stage.addEventListener('pointerdown', this.onDown, { passive: true });
    this.stage.addEventListener('pointerup', this.onUp, { passive: true });
    this.stage.addEventListener('pointercancel', this.onCancel, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    document.documentElement.addEventListener('mouseleave', this.onLeave);
    window.addEventListener('hashchange', this.onHash);
    this.buildKeys();
    document.addEventListener('keydown', this.onKeyDown);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.stage);
    this.intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.last = performance.now();
    });
    this.intersection.observe(this.root);
  }

  private readonly onLeave = (): void => {
    this.ptrOnStage = false;
  };

  private readonly onPointer = (e: PointerEvent): void => {
    this.ptrOnStage = this.drag.on || !!(e.target as Element | null)?.closest?.('#stage');
    if (!(this.gyro.on && e.pointerType === 'touch')) {
      this.ptrTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.ptrTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
    }
    this.ptrClient.x = e.clientX;
    this.ptrClient.y = e.clientY;
    this.ptrClient.valid = e.pointerType !== 'touch'; // no toque não existe "passar por cima"
    this.ptrKnown = true;
    if (this.drag.on && this.selected) this.dragTo(e.clientX);
  };

  /** Arrastar na lata escolhida: gira a lata (e guarda a velocidade para a inércia). */
  private dragTo(clientX: number): void {
    const sel = this.selected;
    if (!sel) return;
    const now = performance.now();
    const dx = clientX - this.drag.lastX;
    const dt = Math.max(1, now - this.drag.lastT) / 1000;
    sel.spin += dx * EFFECTS.spin.perPx;
    const max = EFFECTS.spin.maxVel;
    const inst = Math.max(-max, Math.min(max, (dx * EFFECTS.spin.perPx) / dt));
    this.drag.vel += (inst - this.drag.vel) * 0.4;
    this.drag.lastX = clientX;
    this.drag.lastT = now;
    this.wipeAt(clientX);
    if (!this.drag.moved && Math.abs(clientX - this.drag.startX) > 4) {
      this.drag.moved = true;
      this.spinHinted = true;
      this.spinHintEl?.classList.remove('is-on');
    }
  }

  /** Passa o dedo na lata escolhida: limpa a condensação por onde o ponteiro está (a lata gira junto). */
  private wipeAt(clientX: number): void {
    const sel = this.selected;
    if (!sel) return;
    const r = this.stage.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((this.ptrClient.y - r.top) / r.height) * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObject(sel.model.group.children[0], false)[0];
    const uv = hit?.uv;
    if (!uv) {
      this.drag.pu = -1;
      return;
    }
    this.wiped.add(sel);
    sel.model.paintWipe(uv.x, uv.y, this.drag.pu >= 0 ? this.drag.pu : undefined, this.drag.pv >= 0 ? this.drag.pv : undefined);
    this.drag.pu = uv.x;
    this.drag.pv = uv.y;
  }

  private endDrag(): void {
    if (!this.drag.on) return;
    this.drag.on = false;
    const sel = this.selected;
    if (sel && this.drag.moved) {
      sel.spinVel = performance.now() - this.drag.lastT > 90 ? 0 : this.drag.vel; // parou antes de soltar: sem inércia
      sel.spinIdle = 0;
    }
    try {
      if (this.drag.id >= 0) this.stage.releasePointerCapture(this.drag.id);
    } catch {
      /* já liberado */
    }
    this.drag.id = -1;
  }

  /** Toque no celular: dispara o efeito da lata tocada por alguns segundos. */
  private readonly onDown = (e: PointerEvent): void => {
    this.down = { x: e.clientX, y: e.clientY, t: performance.now(), ok: true };
    this.lastPointerType = e.pointerType;
    this.ptrClient.x = e.clientX; // no toque, as frutinhas se inclinam para onde a pessoa tocou
    this.ptrClient.y = e.clientY;
    this.ptrKnown = true;
    if (!this.interactive()) return;
    const hit = this.pick(e.clientX, e.clientY);
    if (hit) hit.pulse = this.time + LINEUP.hover.tapSeconds;
    if (this.selected && !this.reduced && (hit === this.selected || this.inLid(e.clientX, e.clientY))) {
      // começa a girar a lata escolhida
      Object.assign(this.drag, { on: true, startX: e.clientX, lastX: e.clientX, lastT: performance.now(), vel: 0, moved: false, id: e.pointerId, pu: -1, pv: -1 });
      this.selected.spinVel = 0;
      this.selected.spinIdle = 0;
      try {
        this.stage.setPointerCapture(e.pointerId);
      } catch {
        /* sem captura: o arrastar continua pela janela */
      }
    }
  };

  private readonly onCancel = (): void => {
    this.down.ok = false; // o toque virou rolagem
    this.endDrag();
  };

  /** Clique/toque de verdade (sem arrastar): escolhe a lata, ou fecha o painel ao clicar fora. */
  private readonly onUp = (e: PointerEvent): void => {
    this.endDrag();
    if (!this.down.ok) return;
    this.down.ok = false;
    if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 10 || performance.now() - this.down.t > 700) return;
    this.handleTap(e.clientX, e.clientY);
  };

  private readonly onVisibility = (): void => {
    this.last = performance.now();
  };

  private resize(): void {
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.fruits.resize(w, h);
    this.camera.aspect = w / h;
    // em telas estreitas (celular em pé) afasta a câmera para a lata caber inteira
    const aspect = w / h;
    const k = aspect < 0.8 ? 1 + (0.8 - aspect) * 1.1 : 1;
    this.camBase.set(0, HERO.camera.height * k, HERO.camera.distance * k);
    // espaçamento da fileira final: cabe na tela (celular em pé fica mais junto)
    const halfW = Math.tan((HERO.camera.fov / 2) * (Math.PI / 180)) * HERO.camera.distance * k * aspect;
    this.spacing = Math.min(LINEUP.spacing, Math.max(LINEUP.minSpacing, halfW * LINEUP.spacingFactor));
    this.camera.updateProjectionMatrix();
    if (this.selected) this.layoutFocus();
    this.updateCamera();
    if (this.reduced) this.renderNow();
  }

  /** Trava a rolagem enquanto a entrada toca (sem isso a página "pularia" no fim da animação). */
  private lockScroll(lock: boolean): void {
    document.documentElement.style.overflow = lock ? 'hidden' : '';
  }

  // --------------------------------------------------------------- animação

  private showStatic(): void {
    this.storyEl.classList.add('is-static'); // sem trilho de rolagem: só a primeira tela
    // quem prefere menos movimento vê direto a fileira final, parada (as 3 latas de frente)
    for (const a of this.actors) {
      Object.assign(a.s, zero());
      Object.assign(a.o, { ...zero(), settle: 0 });
    }
    this.lineup.v = 1;
    this.ui.showFinal();
    this.ui.els.names.style.setProperty('--in', '1');
    this.ui.els.final.style.setProperty('--in', '1');
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    this.applyActors();
    this.placeNames();
    this.renderer.render(this.scene, this.camera);
  }

  private play(): void {
    const { timing, hop, start } = HERO;
    const lead = this.actors[0];
    const s = lead.s;
    this.timeline?.kill();
    gsap.killTweensOf(s);
    gsap.killTweensOf(this.idle);
    this.splash.clear();
    this.water.clear();
    Object.assign(s, { x: start.x, y: start.y, rotX: start.rotX, rotY: 0, rotZ: start.rotZ, squash: 0 });
    this.idle.v = 0;
    this.introDone = false;
    this.lockScroll(true);
    this.ui.reset();

    const t0 = timing.fallStart;
    const fall = timing.fallDuration;
    const tl = gsap.timeline();
    tl.add(this.ui.introLogo(), timing.logoIn);

    // queda: tudo termina exatamente no mesmo instante (impacto)
    tl.to(s, { y: 0, duration: fall, ease: 'power2.in' }, t0);
    tl.to(s, { x: 0, duration: fall, ease: 'power1.inOut' }, t0);
    tl.to(s, { rotY: Math.PI * 2 * timing.spins, duration: fall, ease: 'power1.in' }, t0);
    tl.to(s, { rotX: 0, rotZ: 0, duration: fall, ease: 'power2.in' }, t0);
    tl.call(() => this.impact(lead, 1), undefined, t0 + fall);

    // quique
    const tHop = t0 + fall;
    tl.to(s, { y: hop.height, duration: hop.up, ease: 'power2.out' }, tHop);
    tl.to(s, { y: 0, duration: hop.down, ease: 'power2.in' }, tHop + hop.up);
    tl.call(() => this.impact(lead, 0.45), undefined, tHop + hop.up + hop.down);

    // frase de impacto e liberação do modo "em repouso" e da rolagem
    const tEnd = tHop + hop.up + hop.down;
    tl.add(this.ui.introTagline(), tHop + 0.15);
    tl.call(
      () => {
        gsap.to(this.idle, { v: 1, duration: 1.2, ease: 'power1.inOut' });
        this.introDone = true;
        this.lockScroll(false);
        window.dispatchEvent(new Event(INTRO_DONE_EVENT));
        this.ps = this.currentScroll(); // a rolagem começa daqui, sem salto
      },
      undefined,
      tEnd + 0.1,
    );
    this.timeline = tl;
  }

  /** Splash sem batida: onda, gotas e ícones no ponto x (usa o ícone e a cor do sabor da lata). */
  private burst(a: Actor, power: number, x: number): void {
    if (this.splashIcon !== a.id) {
      const tex = this.icons.get(a.id);
      if (tex) this.splash.setIcon(tex);
      this.splashIcon = a.id;
    }
    this.splash.setTint(this.theme.drop);
    this.water.ripple(x, 0, this.time, power);
    this.splash.burst(power, x);
  }

  /** Impacto na água: onda, splash, ícones, achatamento, tremida de câmera, flash e "pulo" das letras. */
  private impact(a: Actor, power: number): void {
    const s = a.s;
    this.burst(a, power, this.xOf(a));

    gsap.killTweensOf(s, 'squash');
    gsap
      .timeline()
      .to(s, { squash: power, duration: 0.06, ease: 'power2.out' })
      .to(s, { squash: 0, duration: 0.9, ease: 'elastic.out(1,0.35)' });

    if (power >= 1) {
      this.ui.flash();
      this.ui.hit();
      const k = { v: 1 };
      gsap.to(k, {
        v: 0,
        duration: 0.55,
        ease: 'power2.out',
        onUpdate: () => {
          this.shake.x = (Math.random() - 0.5) * 0.12 * k.v;
          this.shake.y = (Math.random() - 0.5) * 0.09 * k.v;
        },
        onComplete: () => {
          this.shake.x = 0;
          this.shake.y = 0;
        },
      });
      gsap.killTweensOf(s, 'rotZ');
      gsap
        .timeline()
        .to(s, { rotZ: 0.14, duration: 0.08, ease: 'power1.out' })
        .to(s, { rotZ: 0, duration: 1.2, ease: 'elastic.out(1,0.28)' });
    }
  }

  private currentScroll(): number {
    const rect = this.storyEl.getBoundingClientRect();
    return clamp01(-rect.top / Math.max(1, rect.height - window.innerHeight));
  }

  /** Lê a rolagem, suaviza e move a linha do tempo da história. */
  private updateScrub(dt: number): void {
    if (!this.introDone || !this.story) return;
    const p = this.currentScroll();
    this.ps += (p - this.ps) * (1 - Math.exp(-dt * STORY_SCROLL.smooth));
    if (Math.abs(p - this.ps) < 0.0004) this.ps = p;
    if (this.ps !== this.lastP) {
      this.lastP = this.ps;
      this.story.time(this.ps, false);
      this.applyThemeMix();
      this.root.classList.toggle('is-scrolled', this.ps > 0.03);
    }
  }

  /** Splashes por evento: sair da água, pousar, mergulhar; e a derrapagem da Framboesa (rastro e freada). */
  private checkZones(): void {
    const arriveX = STORY_SCROLL.raspberry.arriveX;
    for (const a of this.actors) {
      const y = a.s.y + a.o.y;
      const x = this.xOf(a);
      const z = zoneOf(y);
      if (a === this.actors[0] && !this.introDone) {
        a.zone = z; // a entrada tem os próprios impactos
        continue;
      }
      if (z !== a.zone) {
        const prev = a.zone;
        a.zone = z;
        if (prev === -1) this.burst(a, 0.9, x); // saiu da água
        else if (prev === 1 && z === 0) this.impact(a, 1); // pousou
        else if (z === -1) this.burst(a, 0.5, x); // mergulhou
      }
      if (a.skid) {
        if (x > 4.6) a.lastWakeX = 99;
        else if (x > arriveX && Math.abs(x - a.lastWakeX) > 0.8) {
          a.lastWakeX = x; // rastro: uma ondinha e gotas a cada passo da derrapagem
          this.burst(a, 0.18, x);
        }
        if (a.prevX > arriveX && x <= arriveX) this.impact(a, 1.25); // freada: onda grande no centro
        a.prevX = x;
      }
    }
  }

  /** Posição X real da lata: movimento de entrada + rolagem + lugar na fileira final. */
  private xOf(a: Actor): number {
    return a.s.x + a.o.x + this.lineup.v * a.row * this.spacing;
  }

  /**
   * Onde a lata aparece de verdade: posição da história + efeito da lata escolhida.
   * A escolhida vem para o centro e para a frente; as outras se afastam, recuam e encolhem.
   */
  private posOf(a: Actor): { x: number; z: number; k: number } {
    const f = this.focus.v;
    let rowSel = 0;
    for (const o of this.actors) rowSel += o.sel * o.row;
    const rest = f * (1 - a.sel);
    const rowEff = a.row - f * rowSel;
    return {
      x: a.s.x + a.o.x + this.lineup.v * this.spacing * rowEff * (1 + FOCUS.spread * rest),
      z: f * (a.sel * FOCUS.frontZ - (1 - a.sel) * FOCUS.backZ),
      k: 1 + f * (a.sel * FOCUS.scaleUp - (1 - a.sel) * FOCUS.scaleDown),
    };
  }

  /** A fileira só reage ao mouse/toque quando está montada. */
  private interactive(): boolean {
    return (this.introDone || this.reduced) && this.lineup.v > 0.98 && this.actors.every((a) => Math.abs(a.s.y + a.o.y) < 0.05);
  }

  /** Qual lata está sob o ponto (x, y) da tela? */
  private pick(clientX: number, clientY: number): Actor | null {
    const r = this.stage.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);
    let best: Actor | null = null;
    let bestDist = Infinity;
    for (const a of this.actors) {
      const hits = this.raycaster.intersectObject(a.model.group.children[0], false); // a parede da lata
      if (hits.length && hits[0].distance < bestDist) {
        best = a;
        bestDist = hits[0].distance;
      }
    }
    return best;
  }

  private handleTap(clientX: number, clientY: number): void {
    if (!this.interactive()) return;
    if (this.selected && this.inLid(clientX, clientY)) {
      this.popCan(this.selected); // clique na tampa: estala a lata
      return;
    }
    const hit = this.pick(clientX, clientY);
    if (hit) {
      if (hit === this.selected) {
        this.selected.crew.cheer();
        this.fruitBurst(this.selected, 0.5);
      }
      else this.select(hit);
    } else if (this.selected) {
      this.deselect();
    }
  }

  /** Calcula para onde a cena se desloca para a lata escolhida ficar na área livre ao lado do painel. */
  private layoutFocus(): void {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    if (!W || !H) return;
    const sheet = W <= PANEL.sheetBreak || W / H < 0.9;
    let zoom = 1;
    let free = 0;
    if (sheet) {
      const sheetH = Math.min(PANEL.sheetMaxHeight, (H * PANEL.sheetVh) / 100);
      free = H - sheetH - PANEL.margin;
      zoom = Math.min(2, Math.max(1, (0.8 * H) / free)); // afasta a câmera para lata + bonequinhos caberem em cima do painel
    } else {
      const pw = Math.min(PANEL.maxWidth, (W * PANEL.widthVw) / 100);
      free = W - pw - 2 * PANEL.margin;
    }
    const pr = this.probe;
    pr.aspect = W / H;
    pr.position.set(0, this.camBase.y * zoom, this.camBase.z * zoom);
    pr.lookAt(this.camTarget);
    pr.updateProjectionMatrix();
    pr.updateMatrixWorld(true);
    const v = new THREE.Vector3(0, 0.12, FOCUS.frontZ).project(pr);
    const px = (v.x * 0.5 + 0.5) * W;
    const py = (1 - (v.y * 0.5 + 0.5)) * H;
    this.layout = sheet
      ? { sheet, zoom, sx: 0, sy: py - free * 0.5, free }
      : { sheet, zoom, sx: px - free * 0.5, sy: 0, free: H };
    for (const a of this.actors) a.crew.setLayout(sheet);
  }

  /** Câmera: afasta (celular) e desloca a imagem enquanto há uma lata escolhida. O céu acompanha por --lift. */
  private updateCamera(): void {
    const f = this.focus.v;
    const L = this.layout;
    const zoom = 1 + (L.zoom - 1) * f;
    this.camera.position.set(this.camBase.x + this.shake.x, this.camBase.y * zoom + this.shake.y, this.camBase.z * zoom);
    this.camera.lookAt(this.camTarget);
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    if (f > 0.0005 && (L.sx !== 0 || L.sy !== 0) && W && H) {
      this.camera.setViewOffset(W, H, L.sx * f, L.sy * f, W, H);
      this.hasViewOffset = true;
    } else if (this.hasViewOffset) {
      this.camera.clearViewOffset();
      this.hasViewOffset = false;
    }
    const lift = `${(L.sy * f).toFixed(1)}px`;
    if (lift !== this.lastLift) {
      this.lastLift = lift;
      this.root.style.setProperty('--lift', lift);
    }
  }

  /** Escolhe uma lata: ela vem para a frente, o painel abre e os bonequinhos entram. */
  private select(a: Actor): void {
    if (this.selected === a) return;
    this.selected = a;
    this.layoutFocus();
    this.lockScroll(true);
    this.root.classList.add('has-focus');
    this.panel.open(a.id, this.reduced ? 0 : FOCUS.seconds * 0.3);
    for (const o of this.actors) {
      if (o === a) o.crew.show(this.reduced ? 0 : FOCUS.mascotDelay, this.reduced);
      else o.crew.hide(this.reduced);
    }
    a.emitT = 0;
    this.renderer.domElement.style.touchAction = 'none'; // arrastar na lata gira em vez de rolar a página
    this.tintTo(THEMES[a.id]); // a página toda passa para a cor do sabor
    this.setHash(a.id);
    this.buzz(EFFECTS.vibrate.select);
    for (const o of [...this.wiped]) this.fadeWipe(o, o === a); // a lata nova começa com a condensação inteira
    for (const o of this.actors) if (o !== a && o.tab > 0) gsap.to(o, { tab: 0, duration: 0.3, overwrite: 'auto' });
    this.burstCall?.kill();
    if (!this.reduced) {
      this.burstCall = gsap.delayedCall(FOCUS.seconds * EFFECTS.burst.delay, () => {
        if (this.selected === a) this.fruitBurst(a, 1);
      });
      if (!this.spinHinted) this.spinHintEl?.classList.add('is-on');
    }
    if (this.reduced) {
      this.focus.v = 1;
      for (const o of this.actors) o.sel = o === a ? 1 : 0;
      this.renderNow();
      return;
    }
    gsap.killTweensOf(this.focus);
    gsap.to(this.focus, { v: 1, duration: FOCUS.seconds, ease: 'power3.inOut' });
    for (const o of this.actors) gsap.to(o, { sel: o === a ? 1 : 0, duration: FOCUS.seconds, ease: 'power3.inOut', overwrite: 'auto' });
    const p = this.posOf(a);
    this.water.ripple(p.x, 0, this.time, 0.5);
    a.emitter.emit(p.x, CAN_TOP_Y + 0.12, 0.15, 6);
  }

  /** Fecha o painel e devolve a lata para a fileira. */
  private deselect(): void {
    if (!this.selected) return;
    const was = this.selected;
    const ae = document.activeElement;
    const giveFocusBack = !ae || ae === document.body || this.panel.contains(ae);
    this.selected = null;
    this.panel.close();
    if (giveFocusBack) this.keyBtns.get(was)?.focus({ preventScroll: true }); // quem fechou pelo teclado volta para a lata
    this.root.classList.remove('has-focus');
    this.lockScroll(false);
    this.endDrag();
    this.renderer.domElement.style.touchAction = '';
    this.burstCall?.kill();
    this.spinHintEl?.classList.remove('is-on');
    for (const o of this.actors) if (o.tab > 0) gsap.to(o, { tab: 0, duration: 0.35, ease: 'power2.inOut', overwrite: 'auto' });
    this.setHash(null);
    for (const o of [...this.wiped]) this.fadeWipe(o, false);
    this.tintTo(this.baseTheme(), true); // a página volta para o creme da fileira
    for (const o of this.actors) o.crew.hide(this.reduced);
    const finish = (): void => {
      if (this.selected) return;
      for (const o of this.actors) o.sel = 0;
    };
    if (this.reduced) {
      this.focus.v = 0;
      finish();
      this.renderNow();
      return;
    }
    gsap.killTweensOf(this.focus);
    gsap.to(this.focus, { v: 0, duration: FOCUS.seconds * 0.85, ease: 'power3.inOut', onComplete: finish });
  }

  /** Sem animação (menos movimento): desenha o estado atual uma vez. */
  private renderNow(): void {
    this.applyActors();
    this.placeNames();
    this.updateCamera();
    this.renderer.render(this.scene, this.camera);
    this.placeCrews();
    this.placeKeys();
    this.updateTapHint();
  }

  /** Põe os bonequinhos 2D sobre a tampa da lata escolhida (projeta a tampa na tela; roda depois do desenho do quadro). */
  private placeCrews(): void {
    const sel = this.selected;
    if (!sel) return;
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    const g = sel.model.group;
    const c = new THREE.Vector3(0, CAN_TOP_Y, 0);
    const e = new THREE.Vector3(CAN.neckRadius, CAN_TOP_Y, 0);
    const f = new THREE.Vector3(0, CAN_TOP_Y, CAN.neckRadius);
    g.localToWorld(c);
    g.localToWorld(e);
    g.localToWorld(f);
    c.project(this.camera);
    e.project(this.camera);
    f.project(this.camera);
    const lidPx = Math.abs(e.x - c.x) * w; // largura da tampa na tela
    const lx = (c.x * 0.5 + 0.5) * w;
    const ly = (1 - (c.y * 0.5 + 0.5)) * h;
    this.lid.x = lx;
    this.lid.y = ly;
    this.lid.w = lidPx;
    this.lid.ry = Math.abs(f.y - c.y) * 0.5 * h; // meia altura da tampa (vista de cima, achatada)
    sel.crew.place(lx, ly, lidPx * FOCUS.crewScale);
  }

  /** O ponto da tela está sobre a tampa da lata escolhida? (elipse achatada, um pouco generosa) */
  private inLid(clientX: number, clientY: number): boolean {
    if (!this.selected || this.lid.w <= 0) return false;
    const r = this.stage.getBoundingClientRect();
    const dx = (clientX - r.left - this.lid.x) / (this.lid.w * 1.0);
    const dy = (clientY - r.top - this.lid.y) / (this.lid.ry * 1.25 + 8);
    return dx * dx + dy * dy <= 1;
  }

  /** Clique na tampa: a argola estala, sai névoa fria, a lata dá um tranco e o confete explode. */
  private popCan(a: Actor): void {
    if (this.reduced || a !== this.selected) return;
    const P = EFFECTS.pop;
    gsap.killTweensOf(a, 'tab');
    gsap.to(a, { tab: 1, duration: P.tabSeconds, ease: 'back.out(3)' });
    gsap.killTweensOf(a.s, 'squash');
    gsap.timeline().to(a.s, { squash: -0.28, duration: 0.05, ease: 'power2.out' }).to(a.s, { squash: 0, duration: 0.8, ease: 'elastic.out(1,0.3)' });
    const k = Math.max(0.7, Math.min(1.2, this.stage.clientHeight / 800));
    this.fruits.mist(this.lid.x, this.lid.y, this.isMobile ? Math.round(P.mistCount * 0.7) : P.mistCount, k, P.mistSeconds);
    this.fruitBurst(a, P.burstAmount);
    const pos = this.posOf(a);
    this.water.ripple(pos.x, pos.z, this.time, 0.7);
    a.emitter.emit(pos.x, CAN_TOP_Y + 0.12, 0.15 + pos.z, 4);
    this.buzz(EFFECTS.vibrate.pop);
    this.spinHinted = true;
    this.spinHintEl?.classList.remove('is-on');
  }

  /** A condensação limpa volta devagar (ou na hora, `instant`) depois que a lata sai de cena. */
  private fadeWipe(a: Actor, instant: boolean): void {
    this.wiped.delete(a);
    gsap.killTweensOf(a.model, 'wipeK');
    if (instant || this.reduced) {
      a.model.clearWipe();
      return;
    }
    const k = { v: 1 };
    gsap.to(k, {
      v: 0,
      duration: EFFECTS.wipe.fadeSeconds,
      ease: 'power1.inOut',
      onUpdate: () => a.model.setWipeFade(k.v),
      onComplete: () => a.model.clearWipe(),
    });
  }

  /** Vibração curta (só no celular, depois de um toque). */
  private buzz(pattern: readonly number[]): void {
    if (this.reduced || this.lastPointerType !== 'touch' || !('vibrate' in navigator)) return;
    try {
      navigator.vibrate([...pattern]);
    } catch {
      /* sem vibração neste aparelho */
    }
  }

  // ---------------------------------------------------------------- inclinar o aparelho

  private readonly onOrient = (e: DeviceOrientationEvent): void => {
    if (e.beta == null || e.gamma == null) return; // computadores mandam um evento vazio
    const g = this.gyro;
    if (!g.base) g.base = { b: e.beta, g: e.gamma };
    g.base.b += (e.beta - g.base.b) * EFFECTS.gyro.drift; // a posição de repouso acompanha a mão
    g.base.g += (e.gamma - g.base.g) * EFFECTS.gyro.drift;
    const R = EFFECTS.gyro.range;
    this.ptrTarget.x = Math.max(-1, Math.min(1, (e.gamma - g.base.g) / R));
    this.ptrTarget.y = Math.max(-1, Math.min(1, (e.beta - g.base.b) / R));
    g.on = true;
  };

  /** Liga o sensor. No iPhone o sistema pede permissão (precisa vir de um toque). */
  private async enableGyro(): Promise<boolean> {
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (!DOE) return false;
    if (typeof DOE.requestPermission === 'function') {
      try {
        if ((await DOE.requestPermission()) !== 'granted') return false;
      } catch {
        return false;
      }
    }
    window.addEventListener('deviceorientation', this.onOrient, true);
    return true;
  }

  /** Celular: Android liga sozinho; iPhone mostra um botão discreto "Ativar inclinação" (a permissão exige um toque). */
  private setupGyroButton(): void {
    if (this.reduced || !window.matchMedia('(pointer: coarse)').matches || !('DeviceOrientationEvent' in window)) return;
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DOE.requestPermission !== 'function') {
      void this.enableGyro();
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hero__gyro';
    btn.textContent = 'Ativar inclinação';
    btn.addEventListener('click', () => {
      void this.enableGyro().then((ok) => {
        btn.classList.remove('is-on');
        window.setTimeout(() => btn.remove(), 400);
        if (!ok) this.gyroBtn = null;
      });
    });
    document.body.appendChild(btn);
    this.gyroBtn = btn;
    window.addEventListener(INTRO_DONE_EVENT, () => btn.classList.add('is-on'), { once: true });
  }

  /** Lata de progresso: nível = rolagem; rótulo = sabor da vez; some com o painel aberto e no rodapé. */
  private updateProgressCan(): void {
    const c = this.pcan;
    if (!c) return;
    const rect = this.storyEl.getBoundingClientRect();
    const onStory = rect.bottom > window.innerHeight * 0.55; // depois da história (rodapé) ela sai
    const C = STORY_SCROLL;
    let label: readonly [string, string];
    if (this.ps * C.screens >= C.lineup.slide.from) label = PROGRESS_FINAL;
    else {
      const i = Math.max(0, Math.min(STORY.length - 1, Math.round(this.themeMix.v)));
      label = [String(i + 1).padStart(2, '0'), FLAVORS[STORY[i]].name];
    }
    c.set(this.ps, label, this.introDone && !this.selected && onStory);
  }

  /** Cursor personalizado: segue o mouse e muda conforme o que há embaixo dele. */
  private updateCursor(dt: number): void {
    const c = this.cursor;
    if (!c) return;
    const on = this.ptrKnown && this.ptrOnStage && this.ptrClient.valid;
    if (!on) {
      c.update(0, 0, 'off', dt);
      return;
    }
    const { x, y } = this.ptrClient;
    let mode: CursorMode = 'idle';
    if (this.drag.on) mode = 'drag';
    else if (this.interactive()) {
      if (this.selected && this.inLid(x, y)) mode = 'lid';
      else if (this.hoverOver) mode = this.hoverOver === this.selected ? 'selected' : 'can';
    }
    this.renderer.domElement.style.cursor = 'none';
    c.update(x, y, mode, dt);
  }

  /** As frutinhas se inclinam para o cursor (ou para o último toque). Sem cursor conhecido, ficam retas. */
  private updateLook(dt: number): void {
    const sel = this.selected;
    if (!sel || this.reduced) return;
    let tx = 0;
    let ty = 0;
    if (this.ptrKnown) {
      const r = this.stage.getBoundingClientRect();
      const W = this.stage.clientWidth;
      const H = this.stage.clientHeight;
      tx = Math.max(-1, Math.min(1, (this.ptrClient.x - r.left - this.lid.x) / (W * 0.4)));
      ty = Math.max(-1, Math.min(1, (this.ptrClient.y - r.top - this.lid.y) / (H * 0.4)));
    }
    sel.crew.look(tx, ty, dt);
  }

  /** Confete de frutinhas saindo da tampa da lata (escala menor para o clique na lata já escolhida). */
  private fruitBurst(a: Actor, amount: number): void {
    if (this.reduced || a !== this.selected || this.lid.w <= 0) return;
    const H = this.stage.clientHeight;
    const k = Math.max(0.7, Math.min(1.2, H / 800));
    const B = EFFECTS.burst;
    const t = THEMES[a.id];
    this.fruits.emit(this.lid.x, this.lid.y, {
      colors: [FLAVORS[a.id].color, t.drop, t.ink, '#FFF3E2'],
      icon: this.iconImage(a.id),
      count: Math.round((this.isMobile ? B.countMobile : B.count) * amount),
      speed: B.speed * k * (0.7 + 0.3 * amount),
      scale: k,
      seconds: B.seconds,
      gravity: B.gravity * k,
      iconShare: B.iconShare,
    });
  }

  private iconImage(id: FlavorId): CanvasImageSource | null {
    const img: unknown = this.icons.get(id)?.image;
    return img instanceof HTMLImageElement || (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) ? img : null;
  }

  /** Dica "Arraste para girar" embaixo da lata escolhida. */
  private placeSpinHint(): void {
    const el = this.spinHintEl;
    const sel = this.selected;
    if (!el || !sel || !el.classList.contains('is-on')) return;
    const pos = this.posOf(sel);
    const v = new THREE.Vector3(pos.x, FLOOR_Y - 0.08, pos.z).project(this.camera);
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    const x = (v.x * 0.5 + 0.5) * W;
    let y = (1 - (v.y * 0.5 + 0.5)) * H + 18;
    if (this.layout.sheet) y = Math.min(y, this.layout.free - 34); // no celular não fica atrás da folha
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateX(-50%)`;
  }

  /** Giro da lata escolhida: inércia depois de soltar, e depois de um tempo volta de frente. */
  private updateSpin(dt: number): void {
    for (const a of this.actors) {
      if (a === this.selected && this.drag.on) continue;
      if (Math.abs(a.spinVel) > 0.05) {
        a.spin += a.spinVel * dt;
        a.spinVel *= Math.exp(-dt * EFFECTS.spin.friction);
        a.spinIdle = 0;
        continue;
      }
      a.spinVel = 0;
      a.spinIdle += dt;
      if (a.spin === 0) continue;
      if (a !== this.selected || a.spinIdle > EFFECTS.spin.hold) {
        const target = Math.round(a.spin / TAU) * TAU;
        if (Math.abs(target - a.spin) < 0.0008) a.spin = 0;
        else a.spin += (target - a.spin) * (1 - Math.exp(-dt * EFFECTS.spin.returnRate));
      }
    }
  }

  /** Dica "Clique numa lata": entra 1,2 s depois de a fileira montar e some para sempre quando a pessoa descobre que as latas respondem. */
  private updateTapHint(): void {
    const el = this.tapHintEl;
    if (!el || this.tapHinted) return;
    if (this.selected || this.hoverOver || this.keyFocus) {
      this.tapHinted = true;
      el.classList.remove('is-on');
      return;
    }
    if (!this.interactive()) {
      this.tapReadyAt = 0;
      el.classList.remove('is-on');
      return;
    }
    if (this.tapReadyAt === 0) this.tapReadyAt = this.time + (this.reduced ? 0 : 1.2);
    el.classList.toggle('is-on', this.time >= this.tapReadyAt);
  }

  /** Teclado: um botão transparente por lata (fica sobre ela na tela). Só aparece no Tab quando a fileira está montada. */
  private buildKeys(): void {
    const wrap = document.createElement('div');
    wrap.className = 'hero__keys';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Sabores VYBE');
    const ordered = [...this.actors].sort((a, b) => a.row - b.row);
    for (const a of ordered) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero__key';
      b.hidden = true;
      b.addEventListener('click', () => {
        if (!this.interactive()) return;
        if (this.selected === a) this.popCan(a); // já escolhida: Enter / Espaço estala a tampa
        else this.select(a);
      });
      b.addEventListener('focus', () => {
        this.keyFocus = a;
      });
      b.addEventListener('blur', () => {
        if (this.keyFocus === a) this.keyFocus = null;
      });
      this.keyBtns.set(a, b);
      wrap.appendChild(b);
    }
    this.root.appendChild(wrap);
    this.keysEl = wrap;
  }

  /** Põe cada botão do teclado sobre a lata (projeta base, topo e lado) e atualiza os textos para leitor de tela. */
  private placeKeys(): void {
    if (!this.keysEl) return;
    const live = this.interactive();
    if (live !== this.keysLive) {
      this.keysLive = live;
      for (const b of this.keyBtns.values()) b.hidden = !live;
      if (!live && this.keyFocus) this.keyBtns.get(this.keyFocus)?.blur();
    }
    if (!live) return;
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    const v = new THREE.Vector3();
    const project = (x: number, y: number, z: number): { x: number; y: number } => {
      v.set(x, y, z).project(this.camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (1 - (v.y * 0.5 + 0.5)) * H };
    };
    for (const [a, b] of this.keyBtns) {
      const pos = this.posOf(a);
      const top = project(pos.x, FLOOR_Y + (CAN_TOP_Y - FLOOR_Y) * pos.k, pos.z);
      const bottom = project(pos.x, FLOOR_Y, pos.z);
      const side = project(pos.x + CAN.radius * pos.k, FLOOR_Y, pos.z);
      const w = Math.max(24, Math.abs(side.x - bottom.x) * 2 + 16);
      const h = Math.max(24, Math.abs(bottom.y - top.y) + 16);
      b.style.width = `${w.toFixed(0)}px`;
      b.style.height = `${h.toFixed(0)}px`;
      b.style.transform = `translate3d(${(bottom.x - w / 2).toFixed(1)}px, ${((top.y + bottom.y) / 2 - h / 2).toFixed(1)}px, 0)`;
      const chosen = a === this.selected;
      if (b.getAttribute('aria-pressed') !== String(chosen)) {
        b.setAttribute('aria-pressed', String(chosen));
        const name = FLAVORS[a.id].name;
        b.setAttribute(
          'aria-label',
          chosen ? `Sabor ${name} escolhido. Enter estala a lata, setas giram, Esc fecha.` : `Escolher o sabor ${name}`,
        );
      }
    }
  }

  /** Setas: com uma lata escolhida giram a lata; sem escolha, passam o foco entre as latas. Esc (no painel) fecha. */
  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !this.interactive()) return;
    const active = document.activeElement;
    const onKey = !!active && [...this.keyBtns.values()].includes(active as HTMLButtonElement);
    if (!onKey && active && active !== document.body) return; // em outro controle (painel, menu...): não mexe
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const sel = this.selected;
    if (sel) {
      if (this.reduced) return;
      e.preventDefault();
      const max = EFFECTS.spin.maxVel;
      sel.spinVel = Math.max(-max, Math.min(max, sel.spinVel + dir * 3.2));
      sel.spinIdle = 0;
      this.spinHinted = true;
      this.spinHintEl?.classList.remove('is-on');
      return;
    }
    if (!onKey) return;
    const order = [...this.keyBtns.values()];
    const i = order.indexOf(active as HTMLButtonElement);
    const next = order[(i + dir + order.length) % order.length];
    e.preventDefault();
    next.focus({ preventScroll: true });
  };

  /** Hover: brilho, aura, ondas na água e chafariz de ícones da fruta. */
  private updateHover(dt: number): void {
    const live = this.interactive();
    const over = live && this.ptrClient.valid ? this.pick(this.ptrClient.x, this.ptrClient.y) : null;
    this.hoverOver = over;
    this.renderer.domElement.style.cursor = this.drag.on ? 'grabbing' : over ? (over === this.selected && !this.reduced ? 'grab' : 'pointer') : '';
    const k = Math.min(1, dt * 7);
    for (const a of this.actors) {
      const target = live && (a === this.selected || a === over || a === this.keyFocus || a.pulse > this.time) ? 1 : 0;
      const before = a.hover;
      a.hover += (target - a.hover) * k;
      if (target === 1 && before < 0.05) {
        a.emitT = 0; // começa soltando ícones já
        this.ui.setNameActive(a.id, true);
      }
      if (target === 0 && a.hover < 0.05) this.ui.setNameActive(a.id, false);
      if (a.hover > 0.4 && target === 1) {
        a.emitT -= dt;
        a.rippleT -= dt;
        const pos = this.posOf(a);
        if (a.emitT <= 0) {
          a.emitT = LINEUP.hover.emitEvery * (a === this.selected ? 2.4 : 1);
          a.emitter.emit(pos.x, CAN_TOP_Y + 0.12, 0.15 + pos.z, 1);
        }
        if (a.rippleT <= 0) {
          a.rippleT = 0.75;
          this.water.ripple(pos.x, pos.z, this.time, 0.35);
        }
      }
    }
  }

  private idleOf(a: Actor): number {
    return (a === this.actors[0] ? this.idle.v : 1) * a.o.settle;
  }

  private applyActors(): void {
    for (const a of this.actors) {
      const idle = this.idleOf(a);
      const bob = Math.sin(this.time * 1.5 + a.phase) * 0.025 * idle;
      const { s, o } = a;
      const h = a.hover;
      const pos = this.posOf(a);
      const x = pos.x;
      const y = s.y + o.y + bob + h * LINEUP.hover.lift;
      const sq = s.squash + o.squash;
      const ky = sq * 0.12;
      const kx = sq * 0.06;
      const g = a.model.group;
      const grow = (1 + h * LINEUP.hover.scale) * pos.k;
      // mantém a base da lata no chão enquanto ela amassa (a escala é feita a partir do centro)
      g.position.set(x, y + FLOOR_Y * ky, pos.z);
      g.scale.set((1 + kx) * grow, (1 - ky) * grow, (1 + kx) * grow);
      const tiltY =
        this.ptr.x * HERO.tilt.y * idle + Math.sin(this.time * 0.9 + a.phase) * 0.06 * idle + h * Math.sin(this.time * 2.2) * 0.22;
      const tiltX = this.ptr.y * HERO.tilt.x * idle;
      g.rotation.set(s.rotX + o.rotX + tiltX, s.rotY + o.rotY + tiltY + a.spin, s.rotZ + o.rotZ);

      // reflexo: espelhado no plano da água (posição refletida, escala Y negativa, rotações X/Z invertidas)
      const m = a.model.mirror;
      m.position.set(g.position.x, 2 * FLOOR_Y - g.position.y, pos.z);
      m.scale.set(g.scale.x, -g.scale.y, g.scale.z);
      m.rotation.set(-g.rotation.x, g.rotation.y, -g.rotation.z);

      const hy = Math.max(0, y);
      a.shadow.position.x = x;
      a.shadow.position.z = pos.z;
      a.shadowMat.opacity = y < -0.05 || hy > 6 ? 0 : 0.55 / (1 + hy * 1.4);
      a.shadow.scale.setScalar((1 / (1 + hy * 0.15)) * pos.k);

      // brilho na cor do sabor: aura atrás da lata + brilho próprio do rótulo
      a.model.setGlow(h * LINEUP.hover.glow);
      a.halo.position.set(x, 0.15 + h * LINEUP.hover.lift, -0.35 + pos.z);
      a.halo.material.opacity = h * LINEUP.hover.halo;
      a.halo.visible = h > 0.003;

      a.model.setTab(a.tab);
      a.floats.update(this.time, pos.x, pos.z, a.sel * this.focus.v, pos.k);
    }
  }

  /** Põe os nomes embaixo de cada lata (projeta a posição 3D na tela). */
  private placeNames(): void {
    if (this.lineup.v < 0.001) return;
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    const v = new THREE.Vector3();
    for (const a of this.actors) {
      const pos = this.posOf(a);
      v.set(pos.x, FLOOR_Y - 0.08, pos.z).project(this.camera);
      this.ui.placeName(a.id, (v.x * 0.5 + 0.5) * w, (1 - (v.y * 0.5 + 0.5)) * h + 14);
    }
  }

  private readonly tick = (): void => {
    this.raf = requestAnimationFrame(this.tick);
    if (!this.visible || document.hidden) return;
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    this.time += dt;

    const follow = Math.min(1, dt * 4);
    this.ptr.x += (this.ptrTarget.x - this.ptr.x) * follow;
    this.ptr.y += (this.ptrTarget.y - this.ptr.y) * follow;
    this.ui.setPointer(this.ptr.x, this.ptr.y);

    this.updateScrub(dt);
    this.updateProgressCan();
    if (this.tintActive) this.applyThemeMix();
    this.updateSpin(dt);
    this.checkZones();
    this.updateHover(dt);
    this.updateCursor(dt);
    this.updateTapHint();
    this.applyActors();
    this.placeNames();

    this.updateCamera();

    this.water.update(this.time);
    this.splash.update(dt);
    for (const a of this.actors) a.emitter.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.placeCrews(); // depois do desenho: usa as matrizes já atualizadas deste quadro
    this.placeKeys();
    this.updateLook(dt);
    this.placeSpinHint();
    this.fruits.update(dt);
  };
}