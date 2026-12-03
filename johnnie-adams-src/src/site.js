import L from 'leaflet';
import { createHomeView, MODEL_PALETTE } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Oak Run plans. Specs and starting prices from public listings, December 2026.
const PLANS = [
  { id: 'ashland', name: 'Ashland', beds: 3, baths: 2.5, sqft: 1445, price: 342950, blurb: 'The lowest starting price in Oak Run, with three bedrooms and two and a half baths.', tags: [] },
  { id: 'whitney', name: 'Whitney', beds: 3, baths: 2, sqft: 1261, price: 348950, blurb: 'The most compact plan on the list: three bedrooms and two full baths.', tags: [] },
  { id: 'greystone', name: 'The Greystone', beds: 4, baths: 3, sqft: 2016, price: 374950, style: 'reverse', garage: 2, blurb: 'A reverse plan with the primary bedroom on the main floor. A two-car garage is standard and a three-car is available.', tags: ['Main-floor primary', 'Walk-in pantry', 'Three-car garage available'] },
  { id: 'springbrook', name: 'The Springbrook', beds: 4, baths: 2.5, sqft: 1940, price: 409950, style: 'two', garage: 3, blurb: 'A two-story with the laundry upstairs by the bedrooms and a sitting area in the primary bath.', tags: ['Upstairs laundry', 'Large primary closet', 'Hardwood floors'] },
  { id: 'brightwood', name: 'The Brightwood', beds: 4, baths: 2.5, sqft: 2063, price: 419950, blurb: 'Four bedrooms and two and a half baths in just over 2,000 square feet.', tags: [] },
  { id: 'hazelwood', name: 'Hazelwood', beds: 4, baths: 3.5, sqft: 2084, price: 419950, blurb: 'Four bedrooms and three and a half baths.', tags: [] },
  { id: 'austin', name: 'Austin', beds: 3, baths: 2, sqft: 1708, price: 429950, style: 'ranch', garage: 3, blurb: 'A true ranch with everything on one level and a three-car garage standard.', tags: ['Covered patio', 'Kitchen island', 'Walk-in pantry', 'Laundry off the primary closet'] },
  { id: 'northbend', name: 'The Northbend', beds: 4, baths: 3.5, sqft: 2298, price: 434950, style: 'model', garage: 3, blurb: 'An open two-story with an office on the first floor and the laundry upstairs. The Oak Run model home is listed at this size: four bedrooms and 2,298 square feet.', tags: ['First-floor office', 'Kitchen island', 'Pantry', 'Hardwood floors', 'Same size as the model home'] },
  { id: 'woodland', name: 'The Woodland II', beds: 4, baths: 3, sqft: 2262, price: 434950, style: 'reverse', garage: 3, blurb: 'A reverse story-and-a-half. The primary suite and a second bedroom or office are on the main level, with a large family room downstairs.', tags: ['Main-level primary', 'Tall main-level ceilings', 'Walk-in pantry', 'Hardwood floors'] },
  { id: 'laurelwood', name: 'Laurelwood II', beds: 4, baths: 2.5, sqft: 2455, price: 461950, blurb: 'An open plan with a formal dining room.', tags: ['Formal dining', 'Hardwood floors'] },
  { id: 'terry', name: 'Terry', beds: 4, baths: 3, sqft: 2901, price: 510950, blurb: 'The largest plan in Oak Run, at 2,901 square feet.', tags: [] },
];
const STYLE = { ranch: 'a ranch', two: 'a two-story', reverse: 'a reverse 1.5', model: 'the model home' };
const MAXSQ = Math.max(...PLANS.map((p) => p.sqft));

// ---------- plans ----------
const sched = $('#sched'), count = $('#count');
let beds = 0, sort = 'price-asc', openId = null;
const rate = { down: 10, apr: 6.5, years: 30 };
function payment(price) {
  const P = price * (1 - rate.down / 100), r = rate.apr / 100 / 12, n = rate.years * 12;
  return r ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
}
function detailHTML(p) {
  const tags = ['Trim package standard', 'Custom cabinetry', '96% efficient furnace', ...p.tags];
  return `<div>
      <p>${esc(p.blurb)}</p>
      <ul class="tags">${tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="cta">
        <button class="btn" type="button" data-ask="${p.id}">Ask about ${esc(p.name.replace(/^The /, 'the '))}</button>
        ${p.style ? `<button class="btn quiet" type="button" data-see="${p.id}">See ${STYLE[p.style]} in 3D</button>` : ''}
      </div>
    </div>
    <div class="est" data-price="${p.price}">
      <h4>Payment estimate</h4>
      <div class="est-row"><label for="dn-${p.id}">Down payment</label><input id="dn-${p.id}" type="range" min="0" max="30" step="1" value="${rate.down}" data-k="down"><output class="num" data-o="down"></output></div>
      <div class="est-row"><label for="ap-${p.id}">Interest rate</label><input id="ap-${p.id}" type="range" min="4" max="9" step="0.125" value="${rate.apr}" data-k="apr"><output class="num" data-o="apr"></output></div>
      <div class="est-row"><label for="yr-${p.id}">Loan length</label><select id="yr-${p.id}" data-k="years"><option value="30">30 years</option><option value="15">15 years</option></select><span></span></div>
      <p class="est-out num"><span data-o="pay"></span> <small>a month</small></p>
      <p class="fine">Principal and interest on the starting price. Taxes, insurance and HOA dues are extra, and 6.5% is only an example rate. Ask a lender for yours.</p>
    </div>`;
}
function paintEst(root) {
  const est = $('.est', root); if (!est) return;
  const price = +est.dataset.price;
  $('[data-o=down]', est).textContent = `${rate.down}% (${money((price * rate.down) / 100)})`;
  $('[data-o=apr]', est).textContent = rate.apr.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
  $('[data-o=pay]', est).textContent = money(payment(price));
  $('[data-k=years]', est).value = String(rate.years);
}
function renderPlans() {
  const list = PLANS.filter((p) => !beds || p.beds === beds);
  const [k, dir] = sort.split('-');
  list.sort((a, b) => (a[k] - b[k]) * (dir === 'asc' ? 1 : -1) || a.price - b.price);
  sched.innerHTML = list.map((p) => {
    const open = p.id === openId, w = Math.round((p.sqft / MAXSQ) * 100);
    return `<li class="plan${open ? ' open' : ''}">
      <button class="plan-row" type="button" aria-expanded="${open}" aria-controls="d-${p.id}" data-id="${p.id}">
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-beds num">${p.beds}</span>
        <span class="p-baths num">${p.baths}</span>
        <span class="meta-m">${p.beds} beds, ${p.baths} baths</span>
        <span class="p-size num"><span class="dim" style="width:calc(${w}% - 5.5rem)"></span>${p.sqft.toLocaleString('en-US')}<i> sq ft</i></span>
        <span class="p-price num">${money(p.price)}</span>
        <span class="p-tog" aria-hidden="true"></span>
      </button>
      <div class="detail" id="d-${p.id}"${open ? '' : ' hidden'}>${open ? detailHTML(p) : ''}</div>
    </li>`;
  }).join('');
  count.textContent = `Showing ${list.length} of ${PLANS.length} plans`;
  if (openId) paintEst(sched);
}
sched.addEventListener('click', (e) => {
  const row = e.target.closest('.plan-row');
  if (row) {
    openId = openId === row.dataset.id ? null : row.dataset.id; renderPlans();
    const again = $(`.plan-row[data-id="${row.dataset.id}"]`); if (again) again.focus({ preventScroll: true });
    return;
  }
  const ask = e.target.closest('[data-ask]');
  if (ask) { $('#fPlan').value = ask.dataset.ask; $('#visit').scrollIntoView(); setTimeout(() => $('#fName') && $('#fName').focus({ preventScroll: true }), 600); return; }
  const see = e.target.closest('[data-see]');
  if (see) {
    const p = PLANS.find((x) => x.id === see.dataset.see);
    setStudio({ type: p.style, garage: p.garage || 3 }); $('#studio').scrollIntoView();
  }
});
sched.addEventListener('input', (e) => {
  const k = e.target.dataset.k; if (!k) return;
  rate[k] = +e.target.value; paintEst(sched);
});
$$('[data-beds]').forEach((b) => b.addEventListener('click', () => {
  beds = +b.dataset.beds; $$('[data-beds]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (openId && beds && PLANS.find((p) => p.id === openId).beds !== beds) openId = null;
  renderPlans();
}));
$('#sort').addEventListener('change', (e) => { sort = e.target.value; renderPlans(); });
renderPlans();
$('#fPlan').insertAdjacentHTML('beforeend', PLANS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join(''));

// ---------- 3D views ----------
const views = {};
function watch(el, make) {
  let v = null, failed = false;
  new IntersectionObserver((es) => {
    const on = es[0].isIntersecting;
    if (on && !v && !failed) { v = make(); if (!v) { failed = true; document.documentElement.classList.add('no-webgl'); return; } }
    if (v) on ? v.start() : v.stop();
  }, { rootMargin: '250px 0px' }).observe(el);
}
const wide = window.innerWidth > 860, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The opener: the model home builds itself on load, then scrolling walks through each stage.
const buildEl = $('#buildStage'), buildSec = $('#build'), steps = $$('.step'), chips = $$('#chips button');
function skyTo(sec) { return (css, dark) => { sec.style.setProperty(sec === buildSec ? '--bg' : '--stage', css); sec.classList.toggle('is-dark', dark); }; }
let scrollT = null, manualT = null, manualY = 0, playRaf = 0, curT = 4, ticking = false;
function push() {
  curT = manualT != null ? manualT : scrollT != null ? scrollT : 4;
  if (views.build) views.build.build(curT);
  const stage = Math.min(4, Math.max(0, Math.ceil(curT - 0.001) - 1));
  chips.forEach((c, i) => { c.classList.toggle('on', i === stage); c.setAttribute('aria-pressed', String(i === stage)); });
}
function play(from, to, ms) {
  cancelAnimationFrame(playRaf); manualY = window.scrollY; const t0 = performance.now();
  const tick = (now) => { const k = Math.min(1, (now - t0) / ms); manualT = from + (to - from) * k; push(); if (k < 1) playRaf = requestAnimationFrame(tick); };
  playRaf = requestAnimationFrame(tick);
}
function onScroll() {
  ticking = false;
  const line = window.innerHeight * (window.innerWidth > 860 ? 0.62 : 0.9);
  let t = null, active = -1;
  steps.forEach((s, i) => { const r = s.getBoundingClientRect(); if (line >= r.top) { t = i + Math.min(1, Math.max(0, (line - r.top) / r.height)); active = i; } });
  steps.forEach((s, i) => s.classList.toggle('on', i === active));
  scrollT = t;
  if (manualT != null && Math.abs(window.scrollY - manualY) > 28) { cancelAnimationFrame(playRaf); manualT = null; }
  push();
}
watch(buildEl, () => {
  views.build = createHomeView(buildEl, {
    type: 'model', palette: MODEL_PALETTE, build: true, spin: 0.025, az: wide ? 0.27 : 0.15, el: 0.3, fill: wide ? 0.69 : 0.8,
    shiftX: (w) => (w > 860 ? 0.205 : 0), shiftY: (w) => (w > 860 ? 0.012 : -0.045),
    day: { az: 38, el: 36, warm: 0.25, night: 0 }, dusk: { az: 78, el: 8, warm: 1, night: 0.86 }, onSky: skyTo(buildSec),
  });
  if (!views.build) return null;
  onScroll();
  if (reduce || window.scrollY > 60) views.build.buildNow(curT);
  else { views.build.buildNow(0); manualT = 0; manualY = window.scrollY; push(); setTimeout(() => { if (manualT === 0) play(0, 4, 10500); }, 500); }
  return views.build;
});
buildEl.addEventListener('homeview:touched', () => $('#heroHint').classList.add('gone'), { once: true });
chips.forEach((c) => c.addEventListener('click', () => { const to = +c.dataset.t; play(curT, to, Math.max(700, Math.abs(to - curT) * 1500)); }));
$('#replay').addEventListener('click', () => { if (views.build) views.build.buildNow(0); play(0, 4, 10500); });
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();

// design studio
const SW = {
  siding: [['Dove gray, as built', MODEL_PALETTE.siding], ['Fog white', '#E7E3D8'], ['Prairie sage', '#8C9A82'], ['Slate blue', '#5C7289'], ['Sandstone', '#B3AC9B']],
  roof: [['Driftwood, as built', MODEL_PALETTE.roof], ['Charcoal', '#3B3F45'], ['Weathered wood', '#8B8172']],
  door: [['Black, as built', MODEL_PALETTE.door], ['Chalk blue', '#1D5FB8'], ['Barn red', '#9A2C24'], ['Walnut', '#6B4428']],
};
const ctl = $('#ctl'), studioSec = $('#studio'), studioEl = $('#studioStage');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
for (const key of Object.keys(SW)) {
  $('#sw' + cap(key)).innerHTML = SW[key].map(([name, c], i) => `<label title="${name}"><input type="radio" name="${key}" value="${c}" data-name="${name}"${i === 0 ? ' checked' : ''}><span style="--c:${c}"></span><span class="sr">${name}</span></label>`).join('');
}
function clock(h) { const m = Math.round((h % 1) * 60), hh = Math.floor(h), ap = hh >= 12 ? 'pm' : 'am'; return `${((hh + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; }
function readCtl() {
  const f = new FormData(ctl);
  for (const key of Object.keys(SW)) $('#o' + cap(key)).textContent = $(`input[name=${key}]:checked`, ctl).dataset.name;
  $('#oTime').textContent = clock(+f.get('time'));
  const real = f.get('type') === 'model'; $('#garageSet').disabled = real; $('#garageNote').hidden = !real;
  return { type: f.get('type'), garage: +(f.get('garage') || 3), stone: !!f.get('stone'), siding: f.get('siding'), roof: f.get('roof'), door: f.get('door'), time: +f.get('time') };
}
function applyStudio(what) {
  const c = readCtl(), v = views.studio; if (!v) return;
  if (!what || what === 'type' || what === 'garage' || what === 'stone') v.set({ type: c.type, garage: c.garage, stone: c.stone });
  if (!what || what === 'siding' || what === 'roof' || what === 'door') v.paint({ siding: c.siding, roof: c.roof, door: c.door });
  if (!what || what === 'time') v.time(c.time);
}
function setStudio(next) {
  if (next.type) $(`input[name=type][value=${next.type}]`, ctl).checked = true;
  if (next.garage) $(`input[name=garage][value="${next.garage}"]`, ctl).checked = true;
  applyStudio('type');
}
ctl.addEventListener('input', (e) => applyStudio(e.target.name));
ctl.addEventListener('submit', (e) => e.preventDefault());
$$('#views button').forEach((b) => b.addEventListener('click', () => views.studio && views.studio.view(b.dataset.view)));
readCtl();
watch(studioEl, () => {
  const c = readCtl();
  views.studio = createHomeView(studioEl, { type: c.type, garage: c.garage, stone: c.stone, palette: { ...MODEL_PALETTE, siding: c.siding, roof: c.roof, door: c.door }, time: c.time, autoRotate: true, view: 'right', fill: wide ? 0.88 : 0.98, onSky: skyTo(studioSec) });
  return views.studio;
});

// ---------- tour request (demo only: nothing is sent or stored) ----------
const formWrap = $('#formWrap'), formHTML = formWrap.innerHTML;
function bindForm() {
  const form = $('#tourForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim(), email = form.email.value.trim();
    const errs = { Name: name ? '' : 'Add your name so we know who to expect.', Email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Add an email address like name@example.com so we can confirm a time.' };
    let first = null;
    for (const k of Object.keys(errs)) {
      const input = $('#f' + k); $('#e' + k).textContent = errs[k];
      input.closest('.field').classList.toggle('bad', !!errs[k]); input.setAttribute('aria-invalid', String(!!errs[k]));
      if (errs[k] && !first) first = input;
    }
    if (first) { first.focus(); return; }
    const plan = PLANS.find((p) => p.id === form.plan.value), when = form.when.value.toLowerCase();
    formWrap.innerHTML = `<div class="sent" role="status" tabindex="-1">
      <h3>Tour request ready</h3>
      <p>${esc(name.split(' ')[0])}, here's what the sales team would get: a ${esc(when)} tour${plan ? `, interested in ${esc(plan.name.replace(/^The /, 'the '))}` : ''}, reply to ${esc(email)}.</p>
      <p class="fine">Because this is a concept site, nothing was sent. To reach Johnnie Adams Homes today, call (816) 607-3151.</p>
      <p><button class="btn quiet" type="button" id="again">Start another request</button></p></div>`;
    $('.sent', formWrap).focus();
    $('#again').addEventListener('click', () => { formWrap.innerHTML = formHTML; $('#fPlan').insertAdjacentHTML('beforeend', PLANS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')); bindForm(); $('#fName').focus(); });
  });
}
bindForm();

// ---------- map (tiles load only when the map scrolls into view) ----------
const mapEl = $('#map'), HOME = [38.857134, -94.8771891], AREA = [38.955, -94.735];
new IntersectionObserver((es, io) => {
  if (!es[0].isIntersecting) return; io.disconnect();
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const map = L.map(mapEl, { scrollWheelZoom: false, dragging: !touch, zoomSnap: 0.5 }).setView(AREA, 10);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  let ok = 0, bad = 0;
  tiles.on('tileload', () => { ok++; mapEl.classList.remove('no-tiles'); });
  tiles.on('tileerror', () => { if (++bad >= 3 && !ok) mapEl.classList.add('no-tiles'); });
  L.marker(HOME, { icon: L.divIcon({ className: 'pin-oak', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }), alt: 'Oak Run model home', keyboard: false })
    .addTo(map).bindTooltip('Oak Run model home', { permanent: true, direction: 'right', offset: [16, 0], className: 'pin-label' });
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
    const z = +b.dataset.zoom; map.setView(z === 10 ? AREA : HOME, z, { animate: !reduce });
    $$('[data-zoom]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
}, { rootMargin: '300px 0px' }).observe(mapEl);

// ---------- chrome ----------
const drawer = $('#drawer');
const openDrawer = () => { if (drawer.showModal) drawer.showModal(); else drawer.setAttribute('open', ''); $('#drawerH').focus(); };
$('#aboutBtn').addEventListener('click', openDrawer); $('#aboutBtn2').addEventListener('click', openDrawer);
$('#drawerX').addEventListener('click', () => drawer.close());
drawer.addEventListener('click', (e) => { if (e.target === drawer) drawer.close(); });
$('#kb').textContent = String(Math.round(document.documentElement.outerHTML.length / 1024 / 10) * 10);
const menuBtn = $('#menuBtn'), links = $('#links');
menuBtn.addEventListener('click', () => { const o = links.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
links.addEventListener('click', (e) => { if (e.target.closest('a')) { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
window.__views = views;
