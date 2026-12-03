import './common.js';
import { createHomeView, MODEL_PALETTE } from '../../src/scene.js';
import { $, $$, watch, reduceMotion, SKY } from './util.js';

// The home page opens on the Oak Run model home building itself, one stage at a time.
const STAGES = [
  ['Foundation', 'It starts where Johnnie did. He owned a concrete foundation and flatwork company before he built homes.'],
  ['Framing', 'Walls go up and the roof trusses drop in. This is the week a lot starts to look like a home.'],
  ['Closed in', 'Roof, sheathing and windows seal the house so work can move inside.'],
  ['Finishes', 'Siding, stone and trim. Trim packages and cabinetry many builders sell as upgrades come standard here.'],
  ['Keys', 'Johnnie oversees each home personally, start to finish. Then the porch light is yours.'],
];
const DUR = [2300, 2700, 2500, 2800, 2800]; // milliseconds per stage

const viewer = $('#buildViewer');
const buttons = $$('#stages button');
const text = $('#stageText');
let view = null, t = 0, raf = 0, shown = 0;

function paint() {
  const stage = Math.max(0, Math.min(4, Math.ceil(t - 1e-4) - 1));
  buttons.forEach((b, i) => {
    b.style.setProperty('--p', Math.max(0, Math.min(1, t - i)).toFixed(3));
    b.setAttribute('aria-pressed', String(i === stage));
  });
  if (stage !== shown) { shown = stage; text.innerHTML = `<strong>${STAGES[stage][0]}.</strong> ${STAGES[stage][1]}`; }
}
function set(v) { t = v; if (view) view.build(t); paint(); }

// Animate t toward `target`, spending DUR[i] on each stage it passes through.
function playTo(target) {
  cancelAnimationFrame(raf);
  const dir = Math.sign(target - t); if (!dir) return;
  const segs = []; let a = t;
  while ((target - a) * dir > 1e-6) {
    const i = Math.max(0, Math.min(4, dir > 0 ? Math.floor(a + 1e-6) : Math.ceil(a - 1e-6) - 1));
    const b = dir > 0 ? Math.min(target, i + 1) : Math.max(target, i);
    segs.push([a, b, Math.abs(b - a) * DUR[i]]); a = b;
  }
  let k = 0, t0 = performance.now();
  const tick = (now) => {
    while (k < segs.length && now - t0 >= segs[k][2]) { t0 += segs[k][2]; k++; }
    if (k >= segs.length) { set(target); return; }
    const [sa, sb, sd] = segs[k];
    set(sa + (sb - sa) * ((now - t0) / sd));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
// Show one stage being built: snap to its start, then play it.
function showStage(from, to) {
  cancelAnimationFrame(raf);
  t = from; if (view) view.buildNow(from); paint();
  if (reduceMotion()) { t = to; if (view) view.buildNow(to); paint(); return; }
  playTo(to);
}

buttons.forEach((b, i) => b.addEventListener('click', () => showStage(i, i + 1)));
$('#replay').addEventListener('click', () => showStage(0, 5));
viewer.addEventListener('homeview:touched', () => $('#buildHint').classList.add('gone'), { once: true });
paint();

watch(viewer, () => {
  const wide = window.innerWidth > 900;
  view = createHomeView(viewer, {
    type: 'model', palette: MODEL_PALETTE, build: true, spin: 0.03,
    az: wide ? 0.3 : 0.2, el: 0.3, fill: wide ? 0.6 : 0.72, shiftY: wide ? 0.035 : 0.06,
    sky: SKY,
    day: { az: 38, el: 36, warm: 0.25, night: 0 },
    dusk: { az: 78, el: 8, warm: 1, night: 0.68 },
    onSky: (css, dark) => { viewer.style.setProperty('--sky', css); viewer.classList.toggle('is-dark', dark); },
  });
  if (!view) return null;
  if (reduceMotion()) { t = 5; view.buildNow(5); paint(); }
  else { view.buildNow(0); setTimeout(() => playTo(5), 700); }
  return view;
});
