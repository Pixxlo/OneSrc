import './common.js';
import { createHomeView, MODEL_PALETTE } from '../../src/scene.js';
import { $, watch, reduceMotion, SKY } from './util.js';

// Three choices on the Oak Run model home: siding color, door color, and the light.
const SW = {
  siding: [['Dove gray', MODEL_PALETTE.siding], ['Warm white', '#E7E3D8'], ['Greige', '#B3AC9B'], ['Sage', '#8C9A82'], ['Slate blue', '#5C7289']],
  door: [['Black', MODEL_PALETTE.door], ['Navy', '#2C3E55'], ['Barn red', '#8E2E26'], ['Walnut', '#6B4428']],
};
const HOURS = { day: 15.5, dusk: 20, night: 21 };
const studio = $('#studio'), el = $('#studioViewer'), form = $('#controls');

for (const key of Object.keys(SW)) {
  $('#sw' + key[0].toUpperCase() + key.slice(1)).innerHTML = SW[key].map(([name, c], i) =>
    `<label title="${name}"><input type="radio" name="${key}" value="${c}"${i === 0 ? ' checked' : ''}><i style="--c:${c}"></i><span class="sr">${name}</span></label>`).join('');
}

let view = null, hour = HOURS.day, raf = 0;
function lightTo(target) {
  cancelAnimationFrame(raf);
  if (!view || reduceMotion()) { hour = target; if (view) view.time(hour); return; }
  const from = hour, t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 900), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    hour = from + (target - from) * e;
    view.time(hour);
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
form.addEventListener('input', (e) => {
  const { name, value } = e.target;
  if (name === 'light') lightTo(HOURS[value]);
  else if (view) view.paint({ [name]: value });
});
form.addEventListener('submit', (e) => e.preventDefault());

watch(el, () => {
  const wide = window.innerWidth > 760, f = new FormData(form);
  hour = HOURS[f.get('light')] || HOURS.day;
  view = createHomeView(el, {
    type: 'model', time: hour, palette: { ...MODEL_PALETTE, siding: f.get('siding'), door: f.get('door') },
    view: 'right', sway: 0.14, fill: wide ? 0.62 : 0.73, shiftX: wide ? 0.08 : 0.09, shiftY: wide ? -0.07 : -0.05, sky: SKY,
    onSky: (css, dark) => { el.style.setProperty('--sky', css); studio.classList.toggle('is-dark', dark); },
  });
  return view;
});
