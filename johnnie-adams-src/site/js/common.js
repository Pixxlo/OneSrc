// Shared by every page: the phone menu.
const btn = document.querySelector('.menu-btn');
const nav = document.getElementById('site-nav');
if (btn && nav) {
  const set = (open) => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu'; };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
  document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !e.target.closest('.site-header')) set(false); });
}
