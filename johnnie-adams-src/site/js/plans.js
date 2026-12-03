import './common.js';
import { PLANS, STYLE_NAME, planName } from './data.js';
import { $, $$, esc, money } from './util.js';

const MAXSQ = Math.max(...PLANS.map((p) => p.sqft));
const list = $('#plans'), count = $('#count');
let beds = 0, sort = 'price-asc', openId = null;
const rate = { down: 10, apr: 6.5, years: 30 };

function payment(price) {
  const P = price * (1 - rate.down / 100), r = rate.apr / 100 / 12, n = rate.years * 12;
  return r ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
}
const designHref = (p) => (p.style === 'model' ? 'design?home=model' : `design?home=${p.style}&garage=${p.garage || 3}`);

function detailHTML(p) {
  const tags = ['Trim package included', 'Cabinetry package included', ...p.tags];
  return `<div>
      <p class="blurb">${esc(p.blurb)}</p>
      <ul class="tags">${tags.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="actions">
        <a class="btn" href="contact?plan=${p.id}">Ask about ${esc(planName(p))}</a>
        ${p.style ? `<a class="btn btn-ghost" href="${designHref(p)}">See ${STYLE_NAME[p.style]} in 3D</a>` : ''}
      </div>
    </div>
    <div class="estimate" data-price="${p.price}">
      <h3>Payment estimate</h3>
      <div class="est-row"><label for="dn-${p.id}">Down payment</label><input id="dn-${p.id}" type="range" min="0" max="30" step="1" value="${rate.down}" data-k="down"><output class="num" data-o="down"></output></div>
      <div class="est-row"><label for="ap-${p.id}">Interest rate</label><input id="ap-${p.id}" type="range" min="4" max="9" step="0.125" value="${rate.apr}" data-k="apr"><output class="num" data-o="apr"></output></div>
      <div class="est-row"><label for="yr-${p.id}">Loan length</label><select id="yr-${p.id}" data-k="years"><option value="30">30 years</option><option value="15">15 years</option></select><span></span></div>
      <p class="est-out num"><span data-o="pay"></span> <small>a month</small></p>
      <p class="fine">Principal and interest on the starting price. Taxes, insurance and HOA dues are extra, and 6.5% is only an example rate. Ask a lender for yours.</p>
    </div>`;
}
function paintEstimate() {
  const est = $('.estimate', list); if (!est) return;
  const price = +est.dataset.price;
  $('[data-o=down]', est).textContent = `${rate.down}% (${money((price * rate.down) / 100)})`;
  $('[data-o=apr]', est).textContent = rate.apr.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
  $('[data-o=pay]', est).textContent = money(payment(price));
  $('[data-k=years]', est).value = String(rate.years);
}
function render() {
  const shown = PLANS.filter((p) => !beds || p.beds === beds);
  const [key, dir] = sort.split('-');
  shown.sort((a, b) => (a[key] - b[key]) * (dir === 'asc' ? 1 : -1) || a.price - b.price);
  list.innerHTML = shown.map((p) => {
    const open = p.id === openId, sq = p.sqft.toLocaleString('en-US');
    return `<li class="plan${open ? ' open' : ''}" id="${p.id}">
      <button class="plan-row" type="button" aria-expanded="${open}" aria-controls="d-${p.id}" data-id="${p.id}">
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-beds num">${p.beds}</span>
        <span class="p-baths num">${p.baths}</span>
        <span class="p-size num"><span class="dim" style="width:calc((100% - 5.5rem) * ${(p.sqft / MAXSQ).toFixed(3)})"></span>${sq}</span>
        <span class="p-meta">${p.beds} beds, ${p.baths} baths, ${sq} sq ft</span>
        <span class="p-price num">${money(p.price)}</span>
        <span class="p-tog" aria-hidden="true"></span>
      </button>
      <div class="plan-detail" id="d-${p.id}"${open ? '' : ' hidden'}>${open ? detailHTML(p) : ''}</div>
    </li>`;
  }).join('');
  count.textContent = `Showing ${shown.length} of ${PLANS.length} plans`;
  paintEstimate();
}

list.addEventListener('click', (e) => {
  const row = e.target.closest('.plan-row'); if (!row) return;
  openId = openId === row.dataset.id ? null : row.dataset.id;
  render();
  const again = $(`.plan-row[data-id="${row.dataset.id}"]`, list); if (again) again.focus({ preventScroll: true });
  history.replaceState(null, '', openId ? `#${openId}` : location.pathname + location.search);
});
list.addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; rate[k] = +e.target.value; paintEstimate(); });
$$('[data-beds]').forEach((b) => b.addEventListener('click', () => {
  beds = +b.dataset.beds;
  $$('[data-beds]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (openId && beds && PLANS.find((p) => p.id === openId).beds !== beds) openId = null;
  render();
}));
$('#sort').addEventListener('change', (e) => { sort = e.target.value; render(); });

// Open a plan from a link like plans#northbend
function fromHash() {
  const id = location.hash.slice(1), p = PLANS.find((x) => x.id === id);
  if (!p) return;
  openId = id;
  if (beds && p.beds !== beds) { beds = 0; $$('[data-beds]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.beds === '0'))); }
  render();
  requestAnimationFrame(() => document.getElementById(id).scrollIntoView({ block: 'start' }));
}
window.addEventListener('hashchange', fromHash);
render();
fromHash();
