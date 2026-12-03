export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

// Creates a 3D view the first time `el` comes near the screen, and pauses it while it's off screen.
export function watch(el, make) {
  let view = null, failed = false;
  const io = new IntersectionObserver((entries) => {
    const on = entries[0].isIntersecting;
    if (on && !view && !failed) {
      view = make();
      if (!view) { failed = true; document.documentElement.classList.add('no-webgl'); io.disconnect(); return; }
    }
    if (view) (on ? view.start() : view.stop());
  }, { rootMargin: '200px 0px' });
  io.observe(el);
}

// Light gray backdrop by day, slate at dusk. Matches the page palette.
export const SKY = { day: '#E4E2DD', gold: '#E8DFD2', dusk: '#5E646B', night: '#2E3237' };
