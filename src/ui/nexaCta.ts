/**
 * Seção "Quer um site assim?": os blocos entram suaves, um depois do outro, quando ela aparece na tela.
 * Sem JavaScript, sem IntersectionObserver ou com "menos movimento" ficam direto no lugar (sem estado escondido).
 */
export function mountNexa(reduced: boolean): void {
  const el = document.getElementById('nexa');
  if (!el || reduced || !('IntersectionObserver' in window)) return;
  el.classList.add('is-armed');
  el.querySelectorAll<HTMLElement>('.nexa__kicker, .nexa__title, .nexa__sub, .nexa__card').forEach((node, i) => node.style.setProperty('--i', String(i)));
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      el.classList.add('is-in');
      io.disconnect();
    },
    { threshold: 0.2 },
  );
  io.observe(el);
}