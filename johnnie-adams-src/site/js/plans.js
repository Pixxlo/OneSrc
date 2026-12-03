import './common.js';
import { PLANS, planName } from './data.js';
import { $, $$, esc, money } from './util.js';

const list = $('#plans');
let beds = 0, openId = null;

// Principal and interest with 10% down, at an example 6.5% rate over 30 years.
function payment(price) {
  const P = price * 0.9, r = 0.065 / 12, n = 360;
  return (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

function detailHTML(p) {
  return `<div>
      <p class="blurb">${esc(p.blurb)}</p>
      <p class="est">About <strong class="num">${money(payment(p.price))}</strong> a month with 10% down, at an example 6.5% rate over 30 years. Taxes, insurance and HOA dues are extra.</p>
    </div>
    <div class="actions">
      <a class="btn" href="contact?plan=${p.id}">Ask about ${esc(planName(p))}</a>
      ${p.model ? '<a class="btn btn-ghost" href="design">See it in 3D</a>' : ''}
    </div>`;
}
function render() {
  const shown = PLANS.filter((p) => !beds || p.beds === beds);
  list.innerHTML = shown.map((p) => {
    const open = p.id === openId, sq = p.sqft.toLocaleString('en-US');
    return `<li class="plan${open ? ' open' : ''}" id="${p.id}">
      <button class="plan-row" type="button" aria-expanded="${open}" aria-controls="d-${p.id}" data-id="${p.id}">
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-beds num">${p.beds}</span>
        <span class="p-baths num">${p.baths}</span>
        <span class="p-size num">${sq}</span>
        <span class="p-meta">${p.beds} beds, ${p.baths} baths, ${sq} sq ft</span>
        <span class="p-price num">${money(p.price)}</span>
        <span class="p-tog" aria-hidden="true"></span>
      </button>
      <div class="plan-detail" id="d-${p.id}"${open ? '' : ' hidden'}>${open ? detailHTML(p) : ''}</div>
    </li>`;
  }).join('');
}

list.addEventListener('click', (e) => {
  const row = e.target.closest('.plan-row'); if (!row) return;
  openId = openId === row.dataset.id ? null : row.dataset.id;
  render();
  const again = $(`.plan-row[data-id="${row.dataset.id}"]`, list); if (again) again.focus({ preventScroll: true });
  history.replaceState(null, '', openId ? `#${openId}` : location.pathname + location.search);
});
$$('[data-beds]').forEach((b) => b.addEventListener('click', () => {
  beds = +b.dataset.beds;
  $$('[data-beds]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (openId && beds && PLANS.find((p) => p.id === openId).beds !== beds) openId = null;
  render();
}));

// Open a plan from a link like plans#northbend
function fromHash() {
  const id = location.hash.slice(1), p = PLANS.find((x) => x.id === id);
  if (!p) return;
  openId = id;
  if (beds && p.beds !== beds) { beds = 0; $$('[data-beds]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.beds === '0'))); }
  render();
  requestAnimationFrame(() => document.getElementById(id).scrollIntoView({ block: 'center' }));
}
window.addEventListener('hashchange', fromHash);
render();
fromHash();
