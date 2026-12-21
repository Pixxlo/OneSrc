// The live floor plan on the home page. The signal is worked out for every
// point on screen from the positions of the four access points and the walls
// in wifi-model.js, on the graphics card where there is one.

import {
  W, D, WALLS, ROOMS, SEGMENTS, LAYOUTS, TX, FIRST_METRE, SLOPE, GOOD, coverage, signalAt,
} from './wifi-model.js?v=951ee084';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const plan = hero.querySelector('.plan');
const canvas = hero.querySelector('.field');
const meter = hero.querySelector('.meter strong');
const spoken = hero.querySelector('.spoken');
const meterBar = hero.querySelector('.meter i');
const switches = [...hero.querySelectorAll('.switch input')];
const CLOSET = [25.5, 10.4];

const aps = LAYOUTS.bunched.map((p) => [...p]);
let map = { x: 0, y: 0, k: 20, tall: false };
let changed = true; // the signal needs working out again
let settled = 0; // when things last moved

// ---------------------------------------------------------------------------
// The drawing: walls, doors, windows and furniture, as SVG

const THICK = { brick: 0.46, block: 0.32, dry: 0.17 };
const p = (x, z) => (map.tall ? [z * map.k, x * map.k] : [x * map.k, z * map.k]);
const n = (v) => v.toFixed(1);

function rect(x, z, w, d, r = 0, cls = '') {
  const [a, b] = p(x, z);
  const [c, e] = map.tall ? [d * map.k, w * map.k] : [w * map.k, d * map.k];
  return `<rect x="${n(a)}" y="${n(b)}" width="${n(c)}" height="${n(e)}" rx="${n(r * map.k)}"${cls && ` class="${cls}"`}/>`;
}
function dot(x, z, r, cls = '') {
  const [a, b] = p(x, z);
  return `<circle cx="${n(a)}" cy="${n(b)}" r="${n(r * map.k)}"${cls && ` class="${cls}"`}/>`;
}
function line(points, cls = '') {
  return `<polyline points="${points.map(([x, z]) => p(x, z).map(n).join()).join(' ')}"${cls && ` class="${cls}"`}/>`;
}
function arc(cx, cz, r, from, to, cls = '') {
  const pts = [];
  for (let i = 0; i <= 14; i += 1) {
    const a = from + ((to - from) * i) / 14;
    pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  return line(pts, cls);
}
function chairs(cx, cz, r, count, turn = 0) {
  let s = '';
  for (let i = 0; i < count; i += 1) {
    const a = turn + (i / count) * Math.PI * 2;
    s += dot(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.24);
  }
  return s;
}

function furniture() {
  let s = '';
  // Reading room
  for (const x of [1.5, 3.7, 5.9]) {
    s += rect(x, 1.5, 1, 4.8);
    s += line([[x + 0.5, 1.5], [x + 0.5, 6.3]]);
    for (let z = 2.3; z < 6.2; z += 0.8) s += line([[x, z], [x + 1, z]]);
  }
  for (const [x, z] of [[11.6, 2.9], [14.8, 4.9], [11.3, 7.3], [15, 9.2]]) s += dot(x, z, 0.72) + chairs(x, z, 1.15, 4, Math.PI / 4);
  for (const z of [7.4, 8.8, 10.2]) s += rect(0.7, z, 1, 0.95, 0.25) + rect(0.7, z, 0.28, 0.95, 0.12);
  s += rect(3.4, 9.2, 3.4, 1, 0.3) + dot(8, 9.7, 0.36);
  // Kids’ corner
  s += dot(4.5, 16.5, 2.1) + dot(4.5, 16.5, 1.55) + dot(4.5, 16.5, 0.9);
  for (const [x, z] of [[2.2, 14.7], [7, 14.9], [1.7, 17.6], [7.3, 17.7]]) s += dot(x, z, 0.44);
  s += rect(0.8, 19.05, 3.2, 0.5) + rect(4.9, 19.05, 3.2, 0.5);
  // Front desk
  s += rect(11, 14.5, 4.4, 0.95, 0.2) + rect(14.45, 15.45, 0.95, 1.5, 0.1) + dot(12.7, 16.1, 0.28) + dot(13.7, 16.1, 0.28);
  s += rect(11.9, 18.5, 2.2, 1, 0.05) + rect(10, 18.2, 0.8, 0.8, 0.1);
  // Meeting room
  s += rect(22.4, 2.85, 6.6, 1.7, 0.5);
  for (let i = 0; i < 5; i += 1) s += dot(23.3 + i * 1.2, 2.35, 0.24) + dot(23.3 + i * 1.2, 5.05, 0.24);
  s += dot(21.8, 3.7, 0.24) + dot(29.6, 3.7, 0.24) + rect(31.3, 2.1, 0.16, 3.2);
  // Restrooms and closet
  s += line([[19.8, 10.5], [23.7, 10.5]]) + line([[21.8, 8.3], [21.8, 9.8]]) + line([[21.8, 11.2], [21.8, 12.7]]);
  for (const [x, z] of [[20.7, 8.4], [22.6, 8.4], [20.7, 11.9], [22.6, 11.9]]) s += rect(x, z, 0.5, 0.72, 0.22);
  s += rect(24.4, 8.5, 0.85, 1, 0.04) + rect(25.6, 8.5, 0.85, 1, 0.04) + line([[24.4, 8.5], [25.25, 9.5]]) + line([[25.6, 8.5], [26.45, 9.5]]);
  // Break room
  s += rect(31.05, 8.35, 0.62, 4.3) + dot(31.36, 9.6, 0.2) + dot(29, 10, 0.62) + chairs(29, 10, 1.02, 4);
  // Office
  for (const z of [15.4, 18]) s += rect(20.1, z, 2, 0.95, 0.06) + dot(21.1, z + 1.35, 0.27) + rect(20.7, z + 0.12, 0.8, 0.16);
  s += rect(24.4, 17.9, 0.95, 1.6, 0.05) + rect(23, 19.1, 1.1, 0.5);
  // Computers
  for (const z of [15.3, 17.7]) {
    s += rect(27, z, 4.3, 0.85, 0.06);
    for (const x of [27.6, 29, 30.4]) s += rect(x - 0.35, z + 0.14, 0.7, 0.14) + dot(x, z + 1.25, 0.24);
  }
  return s;
}

function walls() {
  let solid = '';
  let detail = '';
  for (const [kind, x0, z0, x1, z1, gaps] of WALLS) {
    const across = z0 === z1; // runs along x
    const len = across ? x1 - x0 : z1 - z0;
    const t = THICK[kind];
    const cap = kind === 'brick' ? t / 2 : 0;
    const piece = (a, b, th, cls) => (across ? rect(x0 + a, z0 - th / 2, b - a, th, 0, cls) : rect(x0 - th / 2, z0 + a, th, b - a, 0, cls));
    let s = -cap;
    for (const [a, b, type, swing = 1] of gaps) {
      if (a > s) solid += piece(s, a, t);
      if (type === 'win') {
        detail += piece(a, b, t * 0.72, 'pane');
      } else if (type === 'door') {
        const w = b - a;
        // hinge at the first end, leaf open at a right angle
        const [hx, hz] = across ? [x0 + a, z0] : [x0, z0 + a];
        const open = across ? (swing > 0 ? -Math.PI / 2 : Math.PI / 2) : (swing > 0 ? 0 : Math.PI);
        const shut = across ? 0 : Math.PI / 2;
        const turn = open - shut > Math.PI ? open - Math.PI * 2 : open;
        detail += line([[hx, hz], [hx + w * Math.cos(open), hz + w * Math.sin(open)]], 'leaf');
        detail += arc(hx, hz, w, turn, shut, 'swing');
      } else if (type === 'glass') {
        const mid = (a + b) / 2;
        const w = (b - a) / 2;
        for (const [h, dir] of [[a, 1], [b, -1]]) {
          detail += line([[x0 + h, z0], [x0 + h, z0 + w]], 'leaf');
          detail += arc(x0 + h, z0, w, Math.PI / 2, dir > 0 ? 0 : Math.PI, 'swing');
        }
        detail += dot(x0 + mid, z0, 0.05);
      }
      s = b;
    }
    if (len + cap > s) solid += piece(s, len + cap, t);
  }
  return `<g class="walls">${solid}</g><g class="openings">${detail}</g>`;
}

function grounds() {
  if (hero.clientWidth <= 1080) return ''; // the text sits right above the plan
  let s = '';
  for (const [x, z, r] of [[3.8, -2.5, 1.5], [9.2, -3.2, 1.1], [18.2, -2.7, 1.4], [28.4, -2.8, 1.7], [34.4, 3.2, 1.5], [35.3, 10.8, 1.9], [34.3, 17.4, 1.3]]) {
    let ring = '';
    const count = 9;
    for (let i = 0; i <= count * 8; i += 1) {
      const a = (i / (count * 8)) * Math.PI * 2;
      const q = r * (0.9 + 0.1 * Math.abs(Math.sin((a * count) / 2)));
      ring += `${p(x + q * Math.cos(a), z + q * Math.sin(a)).map(n).join()} `;
    }
    s += `<polyline points="${ring}"/>${dot(x, z, 0.14)}`;
  }
  return s;
}

function cablePath([x, z], i) {
  const lane = CLOSET[0] - 0.45 + i * 0.3;
  const path = [[lane, CLOSET[1]], [lane, z], [x, z]];
  return line(path, 'cable-back') + line(path, 'cable');
}

let cableGroup;

function draw() {
  const w = n((map.tall ? D : W) * map.k);
  const h = n((map.tall ? W : D) * map.k);
  let svg = plan.querySelector('svg');
  if (!svg) {
    plan.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"></svg>');
    svg = plan.querySelector('svg');
  }
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<g class="grounds">${grounds()}</g><g class="furniture">${furniture()}</g><g class="cables"></g>${walls()}`;
  cableGroup = svg.querySelector('.cables');

  plan.querySelectorAll('.tape').forEach((el) => el.remove());
  for (const room of ROOMS) {
    if (!room.label) continue;
    const [x, y] = p(...(map.tall ? room.tall : room.label));
    const el = document.createElement('span');
    el.className = 'tape';
    el.textContent = room.name;
    el.style.left = `${n(x)}px`;
    el.style.top = `${n(y)}px`;
    el.setAttribute('aria-hidden', 'true');
    plan.append(el);
  }
}

// ---------------------------------------------------------------------------
// The signal

const RAYS = 12; // per access point, for soft edges behind walls
const STRIPS = 10; // the sharp version is worked out a strip at a time
const SHADE = {
  ground: [0x0a, 0x31, 0x61], dead: [0x05, 0x1f, 0x45], poor: [0x12, 0x43, 0x80], edge: [0x2c, 0x6a, 0xb2],
  fine: [0x7a, 0xae, 0xe8], good: [0xb6, 0xd5, 0xf7], best: [0xff, 0xff, 0xff],
};
const glsl = (c) => `vec3(${c.map((v) => (v / 255).toFixed(4)).join()})`;

const VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position = vec4(at, 0., 1.); }`;

const SIGNAL = `#version 300 es
precision highp float;
uniform vec4 uSeg[${SEGMENTS.length}];
uniform float uDb[${SEGMENTS.length}];
uniform vec2 uAp[4];
uniform vec4 uMap;
uniform vec3 uRes;
uniform int uRays;
out vec4 o;
float cr(vec2 a, vec2 b){ return a.x * b.y - a.y * b.x; }
float walls(vec2 a, vec2 b){
  vec2 r = b - a;
  float sum = 0.;
  for (int j = 0; j < ${SEGMENTS.length}; j++) {
    vec2 q = uSeg[j].xy - a;
    vec2 s = uSeg[j].zw - uSeg[j].xy;
    float den = cr(r, s);
    float t = cr(q, s) / den;
    float u = cr(q, r) / den;
    if (t > 0. && t < 1. && u >= 0. && u < 1.) sum += uDb[j];
  }
  return sum;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * uRes.z;
  vec2 m = (px - uMap.xy) / uMap.z;
  if (uMap.w > .5) m = m.yx;
  float best = -120.;
  for (int i = 0; i < 4; i++) {
    float open = ${(TX - FIRST_METRE).toFixed(1)} - ${SLOPE.toFixed(1)} * log(max(1., distance(m, uAp[i]))) / 2.302585;
    if (open <= best || open < -98.) continue;
    float lost = 0.;
    for (int k = 0; k < ${RAYS}; k++) {
      if (k >= uRays) break;
      float a = (float(k) + .5) * 6.28318 / float(uRays);
      lost += walls(uAp[i] + .28 * vec2(cos(a), sin(a)), m);
    }
    best = max(best, open - lost / float(uRays));
  }
  o = vec4(clamp((best + 100.) / 72., 0., 1.));
}`;

const PICTURE = `#version 300 es
precision highp float;
uniform sampler2D uSignal;
uniform vec2 uAp[4];
uniform vec4 uMap;
uniform vec3 uRes;
uniform float uTime;
out vec4 o;
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * uRes.z;
  vec2 m = (px - uMap.xy) / uMap.z;
  if (uMap.w > .5) m = m.yx;
  vec2 at = gl_FragCoord.xy / uRes.xy;
  vec2 e = 1. / vec2(textureSize(uSignal, 0));
  float s = texture(uSignal, at).r * 2.;
  s += texture(uSignal, at + e * vec2(1., .35)).r + texture(uSignal, at + e * vec2(-1., -.35)).r;
  s += texture(uSignal, at + e * vec2(-.35, 1.)).r + texture(uSignal, at + e * vec2(.35, -1.)).r;
  s = s / 6. * 72. - 100.;
  float near = 99.;
  for (int i = 0; i < 4; i++) near = min(near, distance(m, uAp[i]));
  s += sin((near - uTime * 1.5) * 2.4) * 1.1 * exp(-near * .17);
  vec2 half_ = vec2(${(W / 2).toFixed(1)}, ${(D / 2).toFixed(1)});
  vec2 q = abs(m - half_) - half_;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  vec3 c;
  if (edge < 0.) {
    c = mix(${glsl(SHADE.dead)}, ${glsl(SHADE.poor)}, smoothstep(-90., -77., s));
    c = mix(c, ${glsl(SHADE.edge)}, smoothstep(-77., -68.5, s));
    c = mix(c, ${glsl(SHADE.fine)}, smoothstep(${(GOOD - 1.2).toFixed(1)}, ${(GOOD + 1.2).toFixed(1)}, s));
    c = mix(c, ${glsl(SHADE.good)}, smoothstep(-66., -54., s));
    c = mix(c, ${glsl(SHADE.best)}, smoothstep(-54., -36., s));
  } else {
    c = mix(${glsl(SHADE.ground)}, ${glsl(SHADE.fine)}, .5 * smoothstep(-86., -56., s));
    vec2 b = abs(m - half_ - vec2(.25, .5)) - half_;
    c *= 1. - .3 * smoothstep(1.5, 0., length(max(b, 0.)));
    c = mix(${glsl(SHADE.ground)}, c, smoothstep(0., 60., px.y));
  }
  c += (hash(gl_FragCoord.xy) - .5) / 160.;
  o = vec4(c, 1.);
}`;

function graphics() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (frag) => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, frag]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.bindAttribLocation(prog, 0, 'at');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    return { prog, at: (name) => gl.getUniformLocation(prog, name) };
  };
  const signal = compile(SIGNAL);
  const picture = compile(PICTURE);
  if (!signal || !picture) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(signal.prog);
  gl.uniform4fv(signal.at('uSeg'), SEGMENTS.flatMap((s) => s.slice(0, 4)));
  gl.uniform1fv(signal.at('uDb'), SEGMENTS.map((s) => s[4]));

  const layer = () => ({ texture: gl.createTexture(), buffer: gl.createFramebuffer(), size: [1, 1] });
  const quick = layer();
  const sharp = layer();
  let showing = quick;

  const allocate = (l, w, h) => {
    l.size = [Math.round(w), Math.round(h)];
    gl.bindTexture(gl.TEXTURE_2D, l.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...l.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) {
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, l.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, l.texture, 0);
  };
  const solve = (l, rays) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, l.buffer);
    gl.viewport(0, 0, ...l.size);
    gl.useProgram(signal.prog);
    gl.uniform2fv(signal.at('uAp'), aps.flat());
    gl.uniform4f(signal.at('uMap'), map.x, map.y, map.k, map.tall ? 1 : 0);
    gl.uniform3f(signal.at('uRes'), ...l.size, canvas.clientWidth / l.size[0]);
    gl.uniform1i(signal.at('uRays'), rays);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    resize(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const full = Math.min(1, 1600 / w);
      allocate(quick, w * full * 0.5, h * full * 0.5);
      allocate(sharp, w * full, h * full);
    },
    quick() {
      solve(quick, 3);
      showing = quick;
    },
    // Returns true once the last strip is done.
    sharpen(strip) {
      const [w, h] = sharp.size;
      const from = Math.floor((h * strip) / STRIPS);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, from, w, Math.floor((h * (strip + 1)) / STRIPS) - from);
      solve(sharp, RAYS);
      gl.disable(gl.SCISSOR_TEST);
      if (strip < STRIPS - 1) return false;
      showing = sharp;
      return true;
    },
    paint(time) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(picture.prog);
      gl.bindTexture(gl.TEXTURE_2D, showing.texture);
      gl.uniform2fv(picture.at('uAp'), aps.flat());
      gl.uniform4f(picture.at('uMap'), map.x, map.y, map.k, map.tall ? 1 : 0);
      gl.uniform3f(picture.at('uRes'), canvas.width, canvas.height, canvas.clientWidth / canvas.width);
      gl.uniform1f(picture.at('uTime'), time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// The same picture without a graphics card: still, and a little coarser.
function plain() {
  const ctx = canvas.getContext('2d');
  const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const color = (x, z) => {
    const s = signalAt(x, z, aps);
    if (x < 0 || x > W || z < 0 || z > D) return mix(SHADE.ground, SHADE.fine, 0.5 * step(-86, -56, s));
    let c = mix(SHADE.dead, SHADE.poor, step(-90, -77, s));
    c = mix(c, SHADE.edge, step(-77, -68.5, s));
    c = mix(c, SHADE.fine, step(GOOD - 1.2, GOOD + 1.2, s));
    c = mix(c, SHADE.good, step(-66, -54, s));
    return mix(c, SHADE.best, step(-54, -36, s));
  };
  const rows = (w, h, from, to) => {
    const img = ctx.createImageData(w, to - from);
    const kx = canvas.clientWidth / w;
    const ky = canvas.clientHeight / h;
    for (let j = from, at = 0; j < to; j += 1) {
      for (let i = 0; i < w; i += 1, at += 4) {
        const x = ((i + 0.5) * kx - map.x) / map.k;
        const z = ((j + 0.5) * ky - map.y) / map.k;
        img.data.set(map.tall ? color(z, x) : color(x, z), at);
        img.data[at + 3] = 255;
      }
    }
    return img;
  };
  // Time a few points first, so a slow phone gets a coarser picture instead of
  // a page that stops answering taps.
  const began = performance.now();
  for (let i = 0; i < 120; i += 1) color(i % W, (i * 7) % D);
  const each = Math.max(0.0005, (performance.now() - began) / 120);
  const within = (ms, least, most) => Math.min(most, Math.max(least, ms / each));
  const sizes = { quick: [1, 1], sharp: [1, 1] };
  let bands = [];
  let row = 0;
  return {
    still: true,
    resize(w, h) {
      for (const [name, points] of [['quick', within(24, 500, 12000)], ['sharp', within(1200, 4000, 90000)]]) {
        const cell = Math.sqrt((w * h) / points);
        sizes[name] = [Math.ceil(w / cell), Math.ceil(h / cell)];
      }
    },
    quick() {
      const [w, h] = sizes.quick;
      const img = rows(w, h, 0, h);
      [canvas.width, canvas.height] = [w, h];
      ctx.putImageData(img, 0, 0);
    },
    // A few rows at a time, for no more than about 10 ms a frame.
    sharpen(pass) {
      const [w, h] = sizes.sharp;
      if (!pass) { bands = []; row = 0; }
      const stop = performance.now() + 10;
      do {
        bands.push([rows(w, h, row, row + 1), row]);
        row += 1;
      } while (row < h && performance.now() < stop);
      if (row < h) return false;
      [canvas.width, canvas.height] = [w, h];
      bands.forEach(([img, y]) => ctx.putImageData(img, 0, y));
      return true;
    },
    paint() {},
  };
}

const picture = graphics() || plain();

// ---------------------------------------------------------------------------
// Moving the access points

const handles = aps.map((_, i) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'ap';
  el.setAttribute('aria-label', `Access point ${i + 1}. Use the arrow keys to move it.`);
  plan.append(el);
  return el;
});
const hint = Object.assign(document.createElement('span'), { className: 'hint', textContent: 'Drag me' });
hint.setAttribute('aria-hidden', 'true');
handles[0].append(hint);

const keep = (v, max) => Math.min(max - 0.6, Math.max(0.6, v));
let shown = -1;
let saying = 0;

function update() {
  handles.forEach((el, i) => {
    const [x, y] = p(...aps[i]);
    el.style.transform = `translate(${n(x)}px, ${n(y)}px)`;
  });
  if (cableGroup) cableGroup.innerHTML = aps.map(cablePath).join('');
  const share = Math.floor(coverage(aps) * 100 + 0.01);
  if (share !== shown) {
    shown = share;
    meter.textContent = `${share}%`;
    meterBar.style.transform = `scaleX(${share / 100})`;
    clearTimeout(saying); // read it out once it stops moving
    saying = setTimeout(() => { spoken.textContent = `${share}% of the floor can hold a video call`; }, 900);
  }
  changed = true;
  settled = performance.now();
  wake();
}

let glide = 0;
function moveTo(layout) {
  cancelAnimationFrame(glide);
  const from = aps.map((a) => [...a]);
  const to = LAYOUTS[layout];
  const start = performance.now();
  const length = calm.matches ? 0 : 950;
  const tick = (now) => {
    const t = length ? Math.min(1, (now - start) / length) : 1;
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    aps.forEach((a, i) => { a[0] = from[i][0] + (to[i][0] - from[i][0]) * e; a[1] = from[i][1] + (to[i][1] - from[i][1]) * e; });
    update();
    if (t < 1) glide = requestAnimationFrame(tick);
  };
  tick(start);
}

function touched() {
  cancelAnimationFrame(glide);
  clearTimeout(opening);
  switches.forEach((s) => { s.checked = false; });
  hint.remove();
}

handles.forEach((el, i) => {
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    el.classList.add('held');
    const box = plan.getBoundingClientRect();
    const [x, y] = p(...aps[i]);
    const grab = [e.clientX - box.left - x, e.clientY - box.top - y];
    const move = (ev) => {
      const b = plan.getBoundingClientRect();
      let mx = (ev.clientX - b.left - grab[0]) / map.k;
      let mz = (ev.clientY - b.top - grab[1]) / map.k;
      if (map.tall) [mx, mz] = [mz, mx];
      touched();
      aps[i][0] = keep(mx, W);
      aps[i][1] = keep(mz, D);
      update();
    };
    const drop = () => {
      el.classList.remove('held');
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', drop);
      el.removeEventListener('pointercancel', drop);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  });
  el.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    const [dx, dz] = map.tall ? [by[1], by[0]] : by;
    touched();
    aps[i][0] = keep(aps[i][0] + dx * 0.5, W);
    aps[i][1] = keep(aps[i][1] + dz * 0.5, D);
    update();
  });
});

switches.forEach((s) => s.addEventListener('change', () => { clearTimeout(opening); moveTo(s.value); }));

// ---------------------------------------------------------------------------
// Fit to the window and run

function fit() {
  const tall = hero.clientWidth < 640;
  plan.style.aspectRatio = tall ? `${D} / ${W}` : `${W} / ${D}`;
  const box = plan.getBoundingClientRect();
  const base = hero.getBoundingClientRect();
  map = { x: box.left - base.left, y: box.top - base.top, k: box.width / (tall ? D : W), tall };
  picture.resize(hero.clientWidth, hero.clientHeight);
  draw();
  update();
}

let visible = true;
let queued = 0;
let pass = 0; // which piece of the sharp version is next; -1 once it's done

function wake() {
  if (!queued && visible && !document.hidden) queued = requestAnimationFrame(frame);
}

function frame(now) {
  queued = 0;
  if (changed) {
    picture.quick();
    changed = false;
    pass = 0;
  } else if (pass >= 0 && now - settled > 120) {
    pass = picture.sharpen(pass) ? -1 : pass + 1;
  }
  const still = calm.matches || picture.still;
  picture.paint(still ? 0 : now / 1000);
  if (!still || pass >= 0) wake();
}

new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
document.addEventListener('visibilitychange', wake);
new ResizeObserver(fit).observe(hero);
fit();

// Open on the badly placed layout, then fix it, so the point makes itself.
switches.find((s) => s.value === 'bunched').checked = true;
const opening = setTimeout(() => {
  switches.find((s) => s.value === 'planned').checked = true;
  moveTo('planned');
}, calm.matches ? 0 : 1500);
