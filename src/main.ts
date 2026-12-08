import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './styles.css';
import { Hero } from './scene/hero';
import { mountFooter } from './ui/footer';
import { mountMenu } from './ui/menu';
import { mountMotionHelp } from './ui/motionHelp';
import { mountNexa } from './ui/nexaCta';
import { mountPreloader } from './ui/preloader';

const root = document.getElementById('hero');
if (!root) throw new Error('Elemento #hero não encontrado');

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pre = mountPreloader(reduced);
const hero = new Hero(root);
hero.onProgress = (p) => pre.progress(p);
hero.onReady = () => pre.finish();
// o menu é montado antes de a hero iniciar: ele escuta o fim da abertura
const menu = mountMenu({ onFlavors: reduced ? undefined : () => hero.goToLineup() });
hero.start().catch((err: unknown) => {
  // sem WebGL ou textura ausente: o texto e o logo continuam visíveis
  console.error('[VYBE] Falha ao iniciar a hero 3D:', err);
  void pre.finish();
  root.classList.add('is-fallback');
  menu.show();
});

mountNexa(reduced);
mountFooter(reduced);

// Animações desligadas no sistema: a hero fica parada, então oferecemos o passo a passo para religar
if (reduced) mountMotionHelp();

// Atalho de teste: tecla R repete a animação de entrada
window.addEventListener('keydown', (e) => {
  if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) hero.replay();
});