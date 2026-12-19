// Entrances: elements marked .rv (or data-hero / data-snap) get the class "in" once they scroll
// into view. The "anim" class on <html> arms the hidden start state only when motion is allowed.
export function startReveal(): () => void {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined;
  root.classList.add('anim');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  document.querySelectorAll('.rv, [data-hero], [data-snap]').forEach((el) => {
    io.observe(el);
  });
  return () => {
    io.disconnect();
  };
}
