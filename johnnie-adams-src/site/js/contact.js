import './common.js';
import { PLANS, planName } from './data.js';
import { $, esc } from './util.js';

// Demo form: checks what's typed and shows what the sales team would receive. Nothing is sent or stored.
const wrap = $('#formWrap'), blank = wrap.innerHTML;

function bind() {
  const form = $('#tourForm');
  form.plan.insertAdjacentHTML('beforeend', PLANS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join(''));
  const want = new URLSearchParams(location.search).get('plan');
  if (PLANS.some((p) => p.id === want)) form.plan.value = want;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim(), email = form.email.value.trim();
    const errors = {
      Name: name ? '' : 'Add your name so the team knows who to expect.',
      Email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Add an email address like name@example.com so the team can confirm a time.',
    };
    let first = null;
    for (const k of Object.keys(errors)) {
      const input = $('#f' + k);
      $('#e' + k).textContent = errors[k];
      input.closest('.field').classList.toggle('bad', !!errors[k]);
      input.setAttribute('aria-invalid', String(!!errors[k]));
      if (errors[k] && !first) first = input;
    }
    if (first) { first.focus(); return; }
    const plan = PLANS.find((p) => p.id === form.plan.value), when = form.when.value.toLowerCase();
    wrap.innerHTML = `<div class="sent" role="status" tabindex="-1">
      <h2>Tour request ready</h2>
      <p>${esc(name.split(' ')[0])}, here's what the sales team would get: a ${esc(when)} tour${plan ? `, interested in ${esc(planName(plan))}` : ''}, with replies to ${esc(email)}.</p>
      <p class="fine">Nothing was sent, because this is a concept site. To reach Johnnie Adams Homes today, call (816) 607-3151.</p>
      <p><button class="btn btn-ghost" type="button" id="again">Start another request</button></p>
    </div>`;
    $('.sent', wrap).focus();
    $('#again').addEventListener('click', () => { wrap.innerHTML = blank; bind(); $('#fName').focus(); });
  });
}
bind();
