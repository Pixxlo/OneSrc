import './common.js';
import { createHomeView, MODEL_PALETTE } from '../../src/scene.js';
import { $, $$, watch, SKY } from './util.js';

const SW = {
  siding: [['Dove gray, as built', MODEL_PALETTE.siding], ['Warm white', '#E7E3D8'], ['Greige', '#B3AC9B'], ['Sage', '#8C9A82'], ['Slate blue', '#5C7289'], ['Charcoal', '#55585C']],
  roof: [['Driftwood, as built', MODEL_PALETTE.roof], ['Charcoal', '#3B3F45'], ['Weathered wood', '#8B8172']],
  door: [['Black, as built', MODEL_PALETTE.door], ['Navy', '#2C3E55'], ['Barn red', '#8E2E26'], ['Walnut', '#6B4428']],
};
const TAGS = {
  model: ['Oak Run model home', '14960 S Red Bird St, Olathe'],
  ranch: ['Ranch', 'Stand-in by style'],
  two: ['Two-story', 'Stand-in by style'],
  reverse: ['Reverse 1.5', 'Stand-in by style, on a walkout lot'],
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const ctl = $('#controls'), el = $('#studioViewer'), tag = $('#studioTag');

for (const key of Object.keys(SW)) {
  $('#sw' + cap(key)).innerHTML = SW[key].map(([name, c], i) =>
    `<label title="${name}"><input type="radio" name="${key}" value="${c}" data-name="${name}"${i === 0 ? ' checked' : ''}><span style="--c:${c}"></span><span class="sr">${name}</span></label>`).join('');
}

// Links from the plans page: design?home=two&garage=3
const params = new URLSearchParams(location.search);
const home = params.get('home'), garage = params.get('garage');
if (TAGS[home]) $(`input[name=type][value=${home}]`, ctl).checked = true;
if (garage === '2' || garage === '3') $(`input[name=garage][value="${garage}"]`, ctl).checked = true;

function clock(h) {
  const hh = Math.floor(h), m = Math.round((h % 1) * 60);
  return `${((hh + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${hh >= 12 ? 'pm' : 'am'}`;
}
function read() {
  const f = new FormData(ctl), type = f.get('type');
  for (const key of Object.keys(SW)) $('#o' + cap(key)).textContent = $(`input[name=${key}]:checked`, ctl).dataset.name;
  $('#oTime').textContent = clock(+f.get('time'));
  $('#garageSet').disabled = type === 'model';
  $('#garageNote').hidden = type !== 'model';
  tag.innerHTML = `<strong>${TAGS[type][0]}</strong>${TAGS[type][1]}`;
  return { type, garage: +(f.get('garage') || 3), stone: !!f.get('stone'), siding: f.get('siding'), roof: f.get('roof'), door: f.get('door'), time: +f.get('time') };
}

let view = null;
function apply(what) {
  const c = read(); if (!view) return;
  if (!what || what === 'type' || what === 'garage' || what === 'stone') view.set({ type: c.type, garage: c.garage, stone: c.stone });
  if (!what || what === 'siding' || what === 'roof' || what === 'door') view.paint({ siding: c.siding, roof: c.roof, door: c.door });
  if (!what || what === 'time') view.time(c.time);
}
ctl.addEventListener('input', (e) => apply(e.target.name));
ctl.addEventListener('submit', (e) => e.preventDefault());
$$('#views button').forEach((b) => b.addEventListener('click', () => {
  if (view) view.view(b.dataset.view);
  $$('#views button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));
read();

watch(el, () => {
  const c = read(), wide = window.innerWidth > 900;
  view = createHomeView(el, {
    type: c.type, garage: c.garage, stone: c.stone, time: c.time,
    palette: { ...MODEL_PALETTE, siding: c.siding, roof: c.roof, door: c.door },
    view: 'right', sway: 0.12, fill: wide ? 0.82 : 0.9, sky: SKY,
    onSky: (css, dark) => { el.style.setProperty('--sky', css); el.classList.toggle('is-dark', dark); },
  });
  return view;
});
