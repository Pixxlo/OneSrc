// Menu, the equipment drawn on the rack, the foam wall, and the contact form.

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------------------------------------------------------------------------
// Menu on small screens

const menu = document.querySelector('.menu');
const nav = document.getElementById('nav');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
};
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});

// ---------------------------------------------------------------------------
// The rack: each front panel is drawn to match its service

const ink = '#071a36';
const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
const jack = (x, y, flip) => `<path d="M0 0h13v9h-2.6v2.4H8.4v1.8H4.6v-1.8H2.6V9H0z" fill="${ink}" transform="translate(${x} ${flip ? y + 13.2 : y})${flip ? ' scale(1 -1)' : ''}"/>`;
const led = (x, y, color = '#fff') => `<circle class="led" cx="${x}" cy="${y}" r="1.9" fill="${color}"/>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">${body}</svg>`;

const art = {
  firewall: () => svg(230, 52, `
    ${range(9, (i) => `<rect x="${i * 7}" y="10" width="3" height="32" rx="1.5" fill="${ink}" opacity=".28"/>`)}
    <rect x="76" y="8" width="150" height="36" rx="3" fill="${ink}" opacity=".16"/>
    ${range(8, (i) => jack(83 + i * 17.6, 20))}
    <g>${range(8, (i) => led(89.5 + i * 17.6, 13.5))}</g>`),
  switch: () => svg(268, 52, `
    <g>${range(12, (i) => led(6.5 + i * 17 + Math.floor(i / 6) * 8, 4, '#0a3161') + led(6.5 + i * 17 + Math.floor(i / 6) * 8, 48, '#0a3161'))}</g>
    ${range(12, (i) => jack(i * 17 + Math.floor(i / 6) * 8, 10, true) + jack(i * 17 + Math.floor(i / 6) * 8, 28))}
    ${range(2, (i) => `<rect x="224" y="${10 + i * 18}" width="40" height="13" rx="2" fill="${ink}"/><rect x="227" y="${13 + i * 18}" width="34" height="7" rx="1" fill="#7094c4"/>`)}`),
  wifi: () => svg(204, 52, `
    ${range(3, (i) => `<g transform="translate(${30 + i * 72} 26)"><circle r="25" fill="#fff"/><circle r="21" fill="none" stroke="#c6d5ea" stroke-width="1.5"/><circle r="8.5" fill="none" stroke="#0a3161" stroke-width="3"/></g>`)}`),
  monitor: () => svg(240, 52, `
    <rect width="150" height="52" rx="4" fill="#03122b"/>
    ${range(23, (i) => `<rect x="${8 + i * 5.9}" y="${i === 14 ? 28 : 10}" width="3.6" height="${i === 14 ? 14 : 32}" rx="1" fill="${i === 14 ? '#b31942' : '#c3daf5'}"/>`)}
    ${range(3, (i) => `<circle cx="${174 + i * 27}" cy="26" r="9" fill="#071a36" stroke="#7094c4" stroke-width="2"/>`)}
    <circle cx="174" cy="26" r="4" fill="#b31942"/>`),
  server: () => svg(280, 88, `
    ${range(8, (i) => {
      const x = (i % 4) * 70;
      const y = i < 4 ? 0 : 46;
      return `<rect x="${x}" y="${y}" width="64" height="41" rx="3" fill="#071a36"/><rect x="${x + 6}" y="${y + 6}" width="34" height="29" rx="2" fill="none" stroke="#7094c4" stroke-width="2"/>${range(4, (k) => `<path d="M${x + 12} ${y + 12 + k * 6}h22" stroke="#7094c4" stroke-width="2"/>`)}`;
    })}
    <g>${range(8, (i) => led((i % 4) * 70 + 53, (i < 4 ? 0 : 46) + 12, '#c3daf5'))}</g>`),
  keyboard: () => svg(236, 52, `
    ${[0, 1, 2].map((row) => range(13, (i) => `<rect x="${row * 4 + i * 17.4}" y="${row * 13.6}" width="14.6" height="11" rx="2" fill="${row === 1 && i === 5 ? '#b31942' : ink}"/>`)).join('')}
    <rect x="56" y="41" width="112" height="11" rx="2" fill="${ink}"/>
    ${range(3, (i) => `<rect x="${4 + i * 17.4}" y="41" width="14.6" height="11" rx="2" fill="${ink}"/><rect x="${172 + i * 17.4}" y="41" width="14.6" height="11" rx="2" fill="${ink}"/>`)}`),
  cables: () => svg(250, 52, `
    ${[['#b31942', 0], ['#fff', 1], ['#c3daf5', 2], ['#b31942', 3], ['#fff', 4]].map(([c, i]) => `<path d="M${10 + i * 22} 0v10c0 ${26 + i * 3} ${118 - i * 4} ${26 + i * 3} ${118 - i * 4} 0V0" transform="translate(${i * 4} 0)" fill="none" stroke="${ink}" stroke-width="9" stroke-opacity=".35"/><path d="M${10 + i * 22} 0v10c0 ${26 + i * 3} ${118 - i * 4} ${26 + i * 3} ${118 - i * 4} 0V0" transform="translate(${i * 4} 0)" fill="none" stroke="${c}" stroke-width="5.5"/>`).join('')}`),
};

document.querySelectorAll('.unit').forEach((unit) => {
  unit.querySelector('summary').insertAdjacentHTML('beforeend', art[unit.dataset.art]());
});

// ---------------------------------------------------------------------------
// The foam wall of a radio test chamber: rows of pyramids lit by the pointer

const about = document.querySelector('.about');
const chamber = about.querySelector('.chamber');
const ctx = chamber.getContext('2d');
let light = { x: 0.74, y: 0.4 };
let want = { ...light };
let lit = 0;

function drawChamber() {
  const w = about.clientWidth;
  const h = about.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (chamber.width !== Math.round(w * dpr) || chamber.height !== Math.round(h * dpr)) {
    chamber.width = Math.round(w * dpr);
    chamber.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const size = w < 640 ? 46 : 68;
  const x0 = (w % size) / 2 - size;
  const lx = light.x * w;
  const ly = light.y * h;
  const lz = size * 3.1;
  const reach = Math.max(420, w * 0.42);
  const faces = [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]];
  for (let y = -size / 2; y < h; y += size) {
    for (let x = x0; x < w; x += size) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      for (const [nx, ny, ax, ay, bx, by] of faces) {
        const px = cx + nx * size * 0.33;
        const py = cy + ny * size * 0.33;
        const dx = lx - px;
        const dy = ly - py;
        const d = Math.hypot(dx, dy, lz);
        const facing = Math.max(0, (nx * 0.8 * dx + ny * 0.8 * dy + 0.6 * lz) / d);
        const fall = 1 / (1 + (Math.hypot(dx, dy) / reach) ** 2 * 3.2);
        const v = 0.05 + 0.95 * facing * fall;
        const a = Math.min(1, v * 1.35);
        const b = Math.max(0, v - 0.62) * 1.5;
        ctx.fillStyle = `rgb(${4 + a * 22 + b * 175} ${20 + a * 74 + b * 130} ${46 + a * 124 + b * 75})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x + ax * size, y + ay * size);
        ctx.lineTo(x + bx * size, y + by * size);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

function followLight() {
  light.x += (want.x - light.x) * 0.14;
  light.y += (want.y - light.y) * 0.14;
  drawChamber();
  lit = Math.hypot(want.x - light.x, want.y - light.y) > 0.002 ? requestAnimationFrame(followLight) : 0;
}

about.addEventListener('pointermove', (e) => {
  const box = about.getBoundingClientRect();
  want = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  if (calm.matches) light = { ...want };
  if (!lit) lit = requestAnimationFrame(followLight);
});
new ResizeObserver(drawChamber).observe(about);

// ---------------------------------------------------------------------------
// Contact form, relayed to info@onesrc.net through FormSubmit (formsubmit.co)

const form = document.querySelector('.form');
const status = form.querySelector('.status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const data = new FormData(form);
  const name = data.get('name');
  const company = data.get('company');
  const label = button.textContent;
  button.disabled = true;
  button.textContent = 'Sending…';

  try {
    const res = await fetch('https://formsubmit.co/ajax/info@onesrc.net', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name,
        email: data.get('email'),
        company: company || 'N/A',
        topic: data.get('topic'),
        message: data.get('message'),
        _subject: `Website contact from ${name}${company ? ` (${company})` : ''}`,
        _template: 'table',
        _honey: data.get('_honey'),
      }),
    });
    const reply = await res.json();
    if (!res.ok || String(reply.success) !== 'true') throw new Error(reply.message || `HTTP ${res.status}`);
    form.reset();
    status.textContent = 'Message sent. You’ll hear back by email.';
  } catch (err) {
    console.error('Contact form error:', err);
    status.innerHTML = 'That didn’t send. Please email <a href="mailto:info@onesrc.net">info@onesrc.net</a> instead.';
  } finally {
    status.classList.add('told');
    button.disabled = false;
    button.textContent = label;
  }
});
