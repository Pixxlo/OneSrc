import './common.js';
import { createHomeView, MODEL_PALETTE } from '../../src/scene.js';
import { $, $$, watch, reduceMotion, SKY } from './util.js';

// The model home builds as the page scrolls. The frame stays pinned and scroll position is the only state:
// the foundation pours once on load, then scrolling runs framing, closing in, finishes and keys.
const section = $('#build'), pin = $('.build-pin', section), viewer = $('#buildViewer');
const panels = $$('#panels .panel'), ticks = $$('#ticks button'), cue = $('#cue');
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
let view = null, intro = 1, stage = 0, queued = false, glide = 0;

const pinTop = () => parseFloat(getComputedStyle(pin).top) || 0;
const travel = () => section.offsetHeight - pin.offsetHeight;
function progress() {
  const d = travel();
  return d > 0 ? clamp01((pinTop() - section.getBoundingClientRect().top) / d) : 0;
}
const buildAt = (p) => (p > 0.002 ? 1 + 4 * p : intro);

function update() {
  queued = false;
  const p = progress(), t = buildAt(p);
  if (view) view.build(t);
  ticks.forEach((b, i) => b.firstElementChild.style.setProperty('--p', clamp01(t - i).toFixed(3)));
  const now = t <= 1.05 ? 0 : Math.min(4, Math.ceil(t - 0.001) - 1);
  if (now !== stage) {
    stage = now;
    panels.forEach((el, i) => el.classList.toggle('on', i === stage));
    ticks.forEach((b, i) => (i === stage ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  }
  cue.classList.toggle('gone', p > 0.002);
}
function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }

// A stage marker scrolls the page to that stage, so the build plays up to it.
function glideTo(i) {
  cancelAnimationFrame(glide);
  const start = window.scrollY;
  const stop = i === 4 ? 1 : (i - 0.03) / 4; // just short of the next stage, so this one stays on screen
  const end = i === 0 ? 0 : Math.round(start + section.getBoundingClientRect().top - pinTop() + stop * travel());
  if (reduceMotion()) { window.scrollTo(0, end); return; }
  const ms = Math.max(500, Math.min(4200, (Math.abs(end - start) / (travel() / 4)) * 1100)), t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    window.scrollTo(0, start + (end - start) * ease(k));
    if (k < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
ticks.forEach((b, i) => b.addEventListener('click', () => glideTo(i)));
['wheel', 'touchstart', 'keydown'].forEach((name) => window.addEventListener(name, () => cancelAnimationFrame(glide), { passive: true }));

function playIntro() {
  if (reduceMotion() || progress() > 0.002) return;
  intro = 0;
  const t0 = performance.now() + 450;
  const step = (now) => {
    const k = clamp01((now - t0) / 2300);
    intro = ease(k);
    update();
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

ticks[0].setAttribute('aria-current', 'step');
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
update();

watch(viewer, () => {
  const wide = window.innerWidth > 900;
  view = createHomeView(viewer, {
    type: 'model', palette: MODEL_PALETTE, build: true, spin: 0.03,
    az: 0.14, el: 0.3, fill: wide ? 0.53 : 0.65, shiftX: wide ? 0.12 : 0.1, shiftY: wide ? -0.14 : -0.08,
    sky: SKY,
    day: { az: 38, el: 36, warm: 0.25, night: 0 },
    dusk: { az: 78, el: 8, warm: 1, night: 0.68 },
    onSky: (css, dark) => { viewer.style.setProperty('--sky', css); viewer.classList.toggle('is-dark', dark); },
  });
  if (!view) return null;
  playIntro();
  view.buildNow(buildAt(progress()));
  update();
  return view;
});
