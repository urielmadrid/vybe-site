/**
 * Tela de abertura: logo e uma lata que enche de líquido enquanto a cena 3D carrega.
 * O HTML/CSS já está em index.html (aparece antes do JavaScript); aqui só controlamos o nível e a saída.
 * Segurança: se o JavaScript falhar, o CSS esconde a tela sozinho depois de alguns segundos.
 */
export interface Preloader {
  /** 0 a 1: nível do líquido. */
  progress(p: number): void;
  /** Enche tudo, espera o tempo mínimo e começa a sumir. Resolve quando a saída começa (a cena já pode tocar por baixo). */
  finish(): Promise<void>;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, ms));

export function mountPreloader(reduced: boolean): Preloader {
  const el = document.getElementById('preloader');
  if (!el) return { progress: () => undefined, finish: async () => undefined };
  const t0 = performance.now();
  const MIN = reduced ? 0 : 1400; // tempo mínimo na tela (para a lata chegar a encher)
  let done = false;
  return {
    progress(p: number): void {
      if (!done) el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    },
    async finish(): Promise<void> {
      if (done) return;
      done = true;
      el.style.setProperty('--p', '1');
      await sleep(Math.max(0, MIN - (performance.now() - t0)) + (reduced ? 0 : 350));
      el.classList.add('is-out');
      window.setTimeout(() => el.remove(), 800);
    },
  };
}