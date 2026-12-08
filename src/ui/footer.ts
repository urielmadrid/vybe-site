/**
 * Rodapé: as latas sobem uma depois da outra quando ele aparece na tela.
 * Sem JavaScript ou com "menos movimento", elas já ficam no lugar (sem estado escondido).
 */
export function mountFooter(reduced: boolean): void {
  const el = document.getElementById('footer');
  if (!el || reduced || !('IntersectionObserver' in window)) return;
  el.classList.add('is-armed');
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      el.classList.add('is-in');
      window.setTimeout(() => el.classList.add('is-settled'), 1600);
      io.disconnect();
    },
    { threshold: 0.15 },
  );
  io.observe(el);
}