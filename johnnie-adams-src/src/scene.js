// Procedural 3D home diorama. One createHomeView() call per canvas on the page.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const backOut = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- textures (drawn once, shared by every view) ----------
let TEX = null;
function textures() {
  if (TEX) return TEX;
  const mk = (w, h, draw, rx, ry, color = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const r = rng(11);
  const gray = (v) => { const n = Math.round(v * 255); return `rgb(${n},${n},${n})`; };
  TEX = {
    lap: mk(8, 64, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#dcdcdc'); gr.addColorStop(0.25, '#f6f6f6'); gr.addColorStop(1, '#ffffff');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, w, 4);
    }, 1, 1 / 0.19),
    batten: mk(64, 8, (g, w, h) => {
      g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff'; g.fillRect(25, 0, 14, h);
      g.fillStyle = '#9a9a9a'; g.fillRect(23, 0, 2, h); g.fillRect(39, 0, 2, h);
    }, 1 / 0.42, 1),
    shingle: mk(128, 128, (g, w, h) => {
      for (let row = 0; row < 4; row++) {
        for (let i = -1; i < 5; i++) {
          g.fillStyle = gray(0.8 + r() * 0.2);
          g.fillRect(i * 32 + (row % 2 ? 16 : 0), row * 32, 31, 32);
        }
        g.fillStyle = 'rgba(0,0,0,.36)'; g.fillRect(0, row * 32, w, 3);
      }
    }, 1 / 1.05, 1 / 0.78),
    stone: mk(128, 128, (g, w, h) => {
      g.fillStyle = '#7d7a74'; g.fillRect(0, 0, w, h);
      let y = 0;
      while (y < h) {
        const rh = 18 + Math.floor(r() * 10); let x = -Math.floor(r() * 20);
        while (x < w) {
          const rw = 22 + Math.floor(r() * 30);
          g.fillStyle = `hsl(${28 + r() * 16},${6 + r() * 12}%,${56 + r() * 24}%)`;
          g.fillRect(x + 1, y + 1, rw - 2, rh - 2); x += rw;
        }
        y += rh;
      }
    }, 1 / 1.4, 1 / 1.4),
    concrete: mk(64, 64, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.07})`; g.fillRect(r() * w, r() * h, 2, 2); }
    }, 1 / 2.2, 1 / 2.2),
    grass: mk(128, 128, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, h); g.fillStyle = '#e4e4e4'; g.fillRect(64, 0, 64, h);
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 3); }
    }, 1 / 3.4, 1 / 3.4),
    strata: mk(64, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#4a4239'); gr.addColorStop(0.045, '#574e44'); gr.addColorStop(0.075, '#8c8377');
      gr.addColorStop(0.4, '#a59d92'); gr.addColorStop(1, '#978f84');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) {
        const y = h * 0.09 + r() * h * 0.9; g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,34,28'},${0.03 + r() * 0.05})`;
        g.fillRect(r() * w, y, 2 + r() * 10, 1);
      }
    }, 1 / 5, 1 / 4.3),
    shake: mk(64, 64, (g, w, h) => {
      for (let row = 0; row < 4; row++) { let x = -Math.floor(r() * 8); while (x < w) { const sw = 8 + Math.floor(r() * 8); g.fillStyle = gray(0.84 + r() * 0.16); g.fillRect(x, row * 16, sw - 1, 16); g.fillStyle = gray(0.55); g.fillRect(x + sw - 1, row * 16, 1, 16); x += sw; } g.fillStyle = gray(0.5); g.fillRect(0, row * 16, w, 2); }
    }, 1 / 0.9, 1 / 0.72),
    wood: mk(8, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, 3); }, 1, 1 / 0.14),
  };
  TEX.grass.rotation = 0.62;
  const lin = (t) => { const b = new THREE.CanvasTexture(t.image); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.copy(t.repeat); b.anisotropy = 8; return b; };
  TEX.shakeB = lin(TEX.shake); TEX.lapB = lin(TEX.lap); TEX.battenB = lin(TEX.batten); TEX.shingleB = lin(TEX.shingle); TEX.stoneB = lin(TEX.stone);
  return TEX;
}

function makeMats(p) {
  const T = textures();
  const S = (o) => new THREE.MeshStandardMaterial(o);
  return {
    siding: S({ color: p.siding, map: T.lap, bumpMap: T.lapB, bumpScale: 1.6, roughness: 0.84 }),
    batten: S({ color: p.siding, map: T.batten, bumpMap: T.battenB, bumpScale: 1.4, roughness: 0.84 }),
    shake: S({ color: p.siding, map: T.shake, bumpMap: T.shakeB, bumpScale: 1.8, roughness: 0.88 }),
    trim: S({ color: p.trim, roughness: 0.7 }),
    soffit: S({ color: p.trim, roughness: 0.8 }),
    roof: S({ color: p.roof, map: T.shingle, bumpMap: T.shingleB, bumpScale: 1.8, roughness: 0.96 }),
    shutter: S({ color: new THREE.Color(p.roof).multiplyScalar(0.62), roughness: 0.8 }),
    stone: S({ color: p.stone || 0xffffff, map: T.stone, bumpMap: T.stoneB, bumpScale: 2.2, roughness: 0.95 }),
    door: S({ color: p.door, roughness: 0.45 }),
    garage: S({ color: p.garage || p.trim, roughness: 0.6 }),
    groove: S({ color: 0x8d8f90, roughness: 0.8 }),
    glassOn: S({ color: 0x8195a6, roughness: 0.05, metalness: 1, emissive: 0xffc77a, emissiveIntensity: 0, envMapIntensity: 1.25 }),
    glassOff: S({ color: 0x8195a6, roughness: 0.05, metalness: 1, emissive: 0xffc77a, emissiveIntensity: 0, envMapIntensity: 1.25 }),
    lamp: S({ color: 0x2a2a2a, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.5 }),
    brass: S({ color: 0xb08d4a, metalness: 0.8, roughness: 0.35 }),
    concrete: S({ color: 0xc4c3bd, map: T.concrete, roughness: 0.95 }),
    flat: S({ color: 0xd3d2cc, map: T.concrete, roughness: 0.95 }),
    joint: S({ color: 0xa3a29c, roughness: 1 }),
    asphalt: S({ color: 0x53575b, map: T.concrete, roughness: 1 }),
    grass: S({ color: 0x86a45c, map: T.grass, roughness: 1 }),
    soil: S({ color: 0xffffff, map: T.strata, roughness: 1 }),
    mulch: S({ color: 0x5b4333, roughness: 1 }),
    lumber: S({ color: 0xd9c09a, roughness: 0.8 }),
    lumber2: S({ color: 0xd9c09a, roughness: 0.8 }),
    leafA: S({ color: 0x42692f, roughness: 0.95 }),
    leafB: S({ color: 0x57803a, roughness: 0.95 }),
    leafC: S({ color: 0x6c9344, roughness: 0.95 }),
    spruceA: S({ color: 0x3a5647, roughness: 1 }),
    spruceB: S({ color: 0x486655, roughness: 1 }),
    bloomR: S({ color: 0xc8362b, roughness: 0.8 }),
    bloomY: S({ color: 0xe0a531, roughness: 0.8 }),
    pot: S({ color: 0x4a3a2f, roughness: 0.7 }),
    fence: S({ color: 0x8a8072, map: T.batten, roughness: 0.95 }),
    rock: S({ color: 0xb9b3a6, roughness: 1, flatShading: true }),
    trunk: S({ color: 0x6b513d, roughness: 1 }),
    deck: S({ color: 0xa27c52, map: T.wood, roughness: 0.8 }),
    dark: S({ color: 0x2c3034, roughness: 0.6 }),
    flag: S({ color: 0xff4f93, roughness: 0.6, emissive: 0xff4f93, emissiveIntensity: 0.25 }),
    string: S({ color: 0x1d5fb8, emissive: 0x1d5fb8, emissiveIntensity: 0.5 }),
  };
}

// World-scale UVs chosen by face normal, so textures tile in metres.
function worldUV(geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }
    else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function blobGeo(r, seed) {
  const g = new THREE.SphereGeometry(r, 10, 8), p = g.attributes.position, a = seed * 1.7;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + 0.17 * Math.sin((x * 3.1) / r + a) * Math.sin((y * 2.7) / r + a * 1.3) * Math.sin((z * 3.7) / r + a * 0.7) + 0.06 * Math.sin(((x + y + z) * 6) / r + a);
    p.setXYZ(i, x * f, y * f * 0.9, z * f);
  }
  g.computeVertexNormals(); return g;
}
function skyEnv(renderer) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#5a92d4'); gr.addColorStop(0.4, '#b4d0ec'); gr.addColorStop(0.495, '#f1f4f5');
  gr.addColorStop(0.505, '#9a9c90'); gr.addColorStop(1, '#646859');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose();
  return env;
}

// ---------- lot ----------
const PL = { x0: -15.5, x1: 15.5, zf: 14, zb: -11.5 };
const profileFor = (walkout) => walkout
  ? [[PL.zf, 0], [1.4, 0], [-5.4, -2.7], [PL.zb, -2.7]]
  : [[PL.zf, 0], [PL.zb, 0]];
function groundY(profile, z) {
  for (let i = 0; i < profile.length - 1; i++) {
    const [z1, y1] = profile[i], [z2, y2] = profile[i + 1];
    if (z <= z1 && z >= z2) return y1 + (y2 - y1) * (z1 - z) / ((z1 - z2) || 1);
  }
  return z > profile[0][0] ? profile[0][1] : profile[profile.length - 1][1];
}

class Kit {
  constructor(m, profile) {
    this.m = m; this.profile = profile;
    this.root = new THREE.Group(); this.house = new THREE.Group(); this.root.add(this.house);
    this.layers = {}; this.frames = []; this.gables = []; this.lamps = [];
    this.depth = profile && profile.length > 2 ? 4.1 : 3.2; this.own = [];
  }
  gy(z, x = 0) { return this.ground ? this.ground(x, z) : groundY(this.profile, z); }
  reg(o, layer, parent) {
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    (this.layers[layer] || (this.layers[layer] = [])).push(o);
    (parent || this.house).add(o);
    o.userData.y0 = o.position.y; o.userData.s0 = o.scale.clone();
    return o;
  }
  box(layer, mat, w, h, d, x, y, z, parent) {
    const me = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d)), mat);
    me.position.set(x, y + h / 2, z);
    return this.reg(me, layer, parent);
  }
  // A heated volume: foundation below, framed wall above.
  vol(x0, x1, z0, z1, y0, h, opts = {}) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    if (opts.found !== false) this.box('slab', this.m.concrete, w - 0.04, y0 + 3.1, d - 0.04, cx, -3.1, cz);
    this.box('shell', opts.mat || this.m.siding, w, h, d, cx, y0, cz);
    if (opts.frame !== false) this.frames.push({ x0, x1, z0, z1, y0, h });
  }
  gable(o) {
    const { cx, cz, ye, L, S, pitch, axis = 'x', ends = 'both', oh = 0.4, rake = 0.32, endMat } = o;
    const a = Math.atan(pitch), rise = (S / 2) * pitch, run = S / 2 + oh, sl = run / Math.cos(a);
    const g = new THREE.Group(); g.position.set(cx, ye, cz); if (axis === 'z') g.rotation.y = Math.PI / 2;
    this.house.add(g);
    for (const s of [1, -1]) {
      const h = new THREE.Group();
      h.position.set(0, rise - (run / 2) * pitch, (s * run) / 2); h.rotation.x = s * a;
      const sof = new THREE.Mesh(new THREE.BoxGeometry(L + 2 * rake, 0.12, sl), this.m.soffit); sof.position.y = 0.06;
      const sh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(L + 2 * rake + 0.06, 0.07, sl + 0.06)), this.m.roof); sh.position.y = 0.155;
      h.add(sof, sh); this.reg(h, 'roof', g);
    }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(L + 2 * rake + 0.06, 0.1, 0.36), this.m.roof);
    cap.position.y = rise + 0.19 * Math.cos(a) - 0.03; this.reg(cap, 'roof', g);
    const tri = new THREE.Shape(); tri.moveTo(-S / 2, 0); tri.lineTo(S / 2, 0); tri.lineTo(0, rise); tri.closePath();
    const mkEnd = (x) => {
      const eg = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false });
      eg.translate(0, 0, -0.06); eg.rotateY(Math.PI / 2); worldUV(eg);
      const me = new THREE.Mesh(eg, endMat || this.m.batten); me.position.x = x; this.reg(me, 'shell', g);
    };
    if (ends === 'both' || ends === 'pos') mkEnd(L / 2 - 0.06);
    if (ends === 'both' || ends === 'neg') mkEnd(-L / 2 + 0.06);
    this.gables.push({ cx, cz, ye, L, S, pitch, axis });
    return rise;
  }
  // A single sloped roof plane (porches): high edge at z0/y0, falling toward +z.
  shed(x0, x1, z0, z1, y0, pitch) {
    const a = Math.atan(pitch), run = Math.abs(z1 - z0), sl = run / Math.cos(a);
    const h = new THREE.Group(); h.position.set((x0 + x1) / 2, y0 - (run / 2) * pitch, (z0 + z1) / 2); h.rotation.x = z1 > z0 ? a : -a;
    const sof = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.12, sl), this.m.soffit); sof.position.y = 0.06;
    const sh = new THREE.Mesh(worldUV(new THREE.BoxGeometry(x1 - x0 + 0.06, 0.07, sl + 0.06)), this.m.roof); sh.position.y = 0.155;
    h.add(sof, sh); return this.reg(h, 'roof');
  }
  win(x, y, z, ry, w, h, o = {}) {
    const { cols = 2, rows = 2, shutters = false, lit = true, sill = true, layer = 'openings' } = o;
    const m = this.m, g = new THREE.Group();
    const add = (mat, bw, bh, bd, px, py, pz) => { const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); me.position.set(px, py, pz); g.add(me); };
    add(m.trim, w + 0.2, h + 0.2, 0.08, 0, 0, 0.03);
    add(lit ? m.glassOn : m.glassOff, w, h, 0.04, 0, 0, 0.065);
    for (let c = 1; c < cols; c++) add(m.trim, 0.04, h, 0.02, -w / 2 + (w * c) / cols, 0, 0.09);
    for (let r = 1; r < rows; r++) add(m.trim, w, 0.04, 0.02, 0, -h / 2 + (h * r) / rows, 0.09);
    if (sill) { add(m.trim, w + 0.34, 0.07, 0.16, 0, -h / 2 - 0.13, 0.07); add(m.trim, w + 0.34, 0.11, 0.11, 0, h / 2 + 0.15, 0.05); }
    if (shutters) for (const s of [-1, 1]) add(m.shutter, 0.4, h + 0.1, 0.05, s * (w / 2 + 0.34), 0, 0.03);
    g.position.set(x, y, z); g.rotation.y = ry;
    return this.reg(g, layer);
  }
  door(x, y, z, sidelight = true, lite = [0.5, 0.5, 1.6]) {
    const m = this.m, g = new THREE.Group();
    const add = (mat, bw, bh, bd, px, py, pz) => { const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); me.position.set(px, py, pz); g.add(me); return me; };
    add(m.trim, 1.2, 2.3, 0.08, 0, 1.15, 0.03);
    add(m.door, 0.96, 2.1, 0.06, 0, 1.05, 0.07);
    add(m.glassOn, lite[0], lite[1], 0.02, 0, lite[2], 0.105);
    if (lite[1] <= 0.6) { add(m.trim, 0.04, 0.5, 0.02, 0, 1.6, 0.115); add(m.trim, 0.5, 0.04, 0.02, 0, 1.6, 0.115); }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), m.brass); knob.position.set(0.36, 1.0, 0.12); g.add(knob);
    if (sidelight) { add(m.trim, 0.5, 2.3, 0.08, -0.85, 1.15, 0.03); add(m.glassOn, 0.3, 1.9, 0.03, -0.85, 1.15, 0.065); }
    add(m.trim, sidelight ? 1.95 : 1.4, 0.14, 0.12, sidelight ? -0.35 : 0, 2.37, 0.05);
    g.position.set(x, y, z); return this.reg(g, 'openings');
  }
  garageDoor(x, y, z, w, windows = true) {
    const m = this.m, g = new THREE.Group(), H = 2.15;
    const add = (mat, bw, bh, bd, px, py, pz) => { const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); me.position.set(px, py, pz); g.add(me); };
    add(m.trim, w + 0.26, H + 0.13, 0.06, 0, H / 2 + 0.065, 0.02);
    add(m.garage, w, H, 0.05, 0, H / 2, 0.055);
    for (let i = 1; i < 4; i++) add(m.groove, w, 0.022, 0.012, 0, (H * i) / 4, 0.084);
    const cols = Math.round(w / 1.2);
    for (let i = 1; i < cols; i++) add(m.groove, 0.022, H * 0.75, 0.012, -w / 2 + (w * i) / cols, H * 0.375, 0.084);
    if (windows) for (let i = 0; i < cols; i++) add(m.glassOff, (w / cols) * 0.62, 0.3, 0.02, -w / 2 + (w * (i + 0.5)) / cols, H * 0.875, 0.085);
    else for (let i = 1; i < cols * 2; i += 2) add(m.groove, 0.022, H, 0.012, -w / 2 + (w * i) / (cols * 2), H / 2, 0.084);
    g.position.set(x, y, z); return this.reg(g, 'openings');
  }
  sconce(x, y, z) {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.12), this.m.lamp); a.position.z = 0.06;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.16), this.m.dark); b.position.set(0, 0.17, 0.07);
    g.add(a, b); g.position.set(x, y, z); this.reg(g, 'finish');
    this.lamps.push(new THREE.Vector3(x, y, z + 0.5));
  }
  column(x, z, y0, y1, stone = true) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.46, 0.85, 0.46)), stone ? this.m.stone : this.m.trim); base.position.y = 0.425;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.54), this.m.trim); cap.position.y = 0.88;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, y1 - y0 - 0.9, 0.24), this.m.trim); post.position.y = 0.9 + (y1 - y0 - 0.9) / 2;
    g.add(base, cap, post); g.position.set(x, y0, z); return this.reg(g, 'posts');
  }
  vent(x, y, z) {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.8, 0.05), this.m.trim);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.06), this.m.shutter);
    g.add(a, b); g.position.set(x, y, z + 0.07); return this.reg(g, 'openings');
  }
  tree(x, z, s, seed) {
    const r = rng(seed), m = this.m, g = new THREE.Group(), leaves = [m.leafA, m.leafB, m.leafC];
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.17 * s, 2.6 * s, 7), m.trunk); trunk.position.y = 1.3 * s; g.add(trunk);
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28, d = i ? (0.5 + r() * 0.75) * s : 0, rad = (i ? 0.62 + r() * 0.45 : 1.05) * s;
      const blob = new THREE.Mesh(blobGeo(rad, seed + i), leaves[Math.floor(r() * 3)]);
      blob.position.set(Math.cos(a) * d, (2.9 + r() * 1.5 + (i ? 0 : 0.5)) * s, Math.sin(a) * d); blob.rotation.y = r() * 3; g.add(blob);
    }
    g.position.set(x, this.gy(z, x), z); return this.reg(g, 'green', this.root);
  }
  spruce(x, z, h, seed = 1) {
    const r = rng(seed), m = this.m, g = new THREE.Group(), n = 9, R = h * 0.27;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1, 6), m.trunk); trunk.position.y = 0.5; g.add(trunk);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), rad = R * Math.pow(1 - t, 0.85) + 0.14, hh = (h / n) * 2.1;
      const c = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, 9), i % 2 ? m.spruceA : m.spruceB);
      c.position.y = 0.45 + t * (h - hh * 0.62) + hh / 2 - 0.2; c.rotation.y = r() * 3; g.add(c);
    }
    g.position.set(x, this.gy(z, x), z); return this.reg(g, 'green', this.root);
  }
  shrub(x, z, s = 1, y = 0, mat) {
    const me = new THREE.Mesh(blobGeo(0.5 * s, Math.round(x * 7 + z * 13)), mat || (s > 1 ? this.m.leafB : this.m.leafA));
    me.scale.y = 0.85; me.position.set(x, y + 0.3 * s, z); return this.reg(me, 'green');
  }
  // street, sidewalk, soil block and lawn
  lot() {
    const m = this.m, W = PL.x1 - PL.x0, cx = (PL.x0 + PL.x1) / 2;
    const s = new THREE.Shape();
    this.profile.forEach(([z, y], i) => (i ? s.lineTo(-z, y - 0.03) : s.moveTo(-z, y - 0.03)));
    s.lineTo(-PL.zb, -this.depth); s.lineTo(-PL.zf, -this.depth); s.closePath();
    const sg = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
    sg.rotateY(Math.PI / 2); sg.translate(PL.x0, 0, 0); worldUV(sg);
    const soil = new THREE.Mesh(sg, m.soil); this.reg(soil, 'lot', this.root);
    const D = PL.zf - PL.zb, gg = new THREE.PlaneGeometry(W, D, 1, 64);
    gg.rotateX(-Math.PI / 2); gg.translate(cx, 0, (PL.zf + PL.zb) / 2);
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, this.gy(p.getZ(i)));
    gg.computeVertexNormals(); worldUV(gg);
    const grass = new THREE.Mesh(gg, m.grass); this.reg(grass, 'lot', this.root);
    const zs = PL.zf - 2.6; // street edge
    this.box('lot', m.asphalt, W, 0.1, 2.6, cx, -0.06, PL.zf - 1.3, this.root);
    this.box('lot', m.concrete, W, 0.17, 0.2, cx, 0, zs - 0.1, this.root);
    this.box('lot', m.concrete, W, 0.07, 1.3, cx, 0, zs - 1.9, this.root);
    this.zCurb = zs - 0.2; this.zWalk = zs - 1.9;
  }
}

// ---------- house types ----------
function garageFront(k, XM, X1, ZG, F, E, three, stone) {
  const m = k.m;
  if (three) {
    k.garageDoor(XM + 0.6 + 2.45, 0.12, ZG, 4.9); k.garageDoor(XM + 6.1 + 1.35, 0.12, ZG, 2.7);
    k.sconce(XM + 0.28, 2.0, ZG); k.sconce(XM + 5.8, 2.0, ZG); k.sconce(X1 - 0.28, 2.0, ZG);
    if (stone) for (const [x, w] of [[XM + 0.3, 0.5], [XM + 5.8, 0.36], [X1 - 0.3, 0.5]]) k.box('stone', m.stone, w, 1.05, 0.1, x, 0.0, ZG + 0.05);
  } else {
    k.garageDoor(XM + 0.7 + 2.45, 0.12, ZG, 4.9);
    k.sconce(XM + 0.33, 2.0, ZG); k.sconce(X1 - 0.33, 2.0, ZG);
    if (stone) for (const x of [XM + 0.35, X1 - 0.35]) k.box('stone', m.stone, 0.56, 1.05, 0.1, x, 0.0, ZG + 0.05);
  }
}
function drive(k, XM, X1, ZG) {
  const m = k.m, x0 = XM + 0.3, x1 = X1 - 0.3, len = k.zCurb - ZG;
  k.box('flat', m.flat, x1 - x0, 0.085, len, (x0 + x1) / 2, 0, ZG + len / 2);
  for (let z = ZG + 2.2; z < k.zCurb - 0.5; z += 2.2) k.box('flat', m.joint, x1 - x0, 0.09, 0.035, (x0 + x1) / 2, 0, z);
  k.box('flat', m.joint, 0.035, 0.09, len, (x0 + x1) / 2, 0, ZG + len / 2);
  // mailbox
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), m.trim); post.position.y = 0.525;
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.48), m.dark); bx.position.y = 1.12;
  g.add(post, bx); g.position.set(x0 - 0.7, 0, k.zCurb - 0.45); k.reg(g, 'green');
}

function walk(k, wx, z0, xDrive) {
  const m = k.m, len = 2.3, x0 = wx - 0.625, x1 = xDrive;
  k.box('flat', m.flat, 1.25, 0.07, len, wx, 0, z0 + len / 2);
  k.box('flat', m.flat, x1 - x0, 0.07, 1.25, (x0 + x1) / 2, 0, z0 + len - 0.625);
}

function buildRanch(k, o) {
  const m = k.m, walkout = !!o.walkout, three = o.garage === 3;
  const F = 0.3, H = walkout ? 3.05 : 2.75, E = F + H, gw = three ? 9.4 : 6.3;
  const X0 = -9.5, XB = X0 + 4.8, XM = 2.5, X1 = XM + gw, ZB = -5, ZF = 3.5, ZBUMP = 4.9, ZG = 5.3, CZ = (ZB + ZF) / 2;
  const pMain = (walkout ? 8 : 6) / 12, pBump = (walkout ? 10 : 8) / 12, pGar = (three ? 5 : 6.5) / 12;
  k.house.position.x = -(X0 + X1) / 2;
  k.lot();
  // volumes
  k.vol(X0, X1, ZB, ZF, F, H);
  k.vol(X0, XB, ZF - 0.05, ZBUMP, F, H);
  k.vol(XM, X1, ZF - 0.05, ZG, F, H);
  // roofs
  k.gable({ cx: (X0 + X1) / 2, cz: CZ, ye: E, L: X1 - X0, S: ZF - ZB, pitch: pMain });
  k.gable({ cx: (X0 + XB) / 2, cz: (ZBUMP + CZ) / 2, ye: E, L: ZBUMP - CZ, S: XB - X0, pitch: pBump, axis: 'z', ends: 'neg' });
  k.gable({ cx: (XM + X1) / 2, cz: (ZG + CZ) / 2, ye: E, L: ZG - CZ, S: gw, pitch: pGar, axis: 'z', ends: 'neg' });
  // porch
  const PZ = 5.0;
  k.box('slab', m.concrete, XM - XB, 0.24, PZ - ZF, (XB + XM) / 2, 0, (ZF + PZ) / 2);
  k.box('slab', m.concrete, 1.7, 0.12, 0.45, XM - 1.9, 0, PZ + 0.22);
  k.shed(XB - 0.1, XM + 0.1, ZF + 0.38, PZ + 0.3, E - 0.38 * pMain, pMain);
  const beamY = E - (PZ - 0.15 - ZF) * pMain - 0.26;
  k.box('posts', m.trim, XM - XB, 0.24, 0.2, (XB + XM) / 2, beamY, PZ - 0.15);
  for (const x of [XB + 0.3, (XB + XM) / 2 - 0.9, XM - 0.3]) k.column(x, PZ - 0.15, 0.24, beamY, o.stone !== false);
  // front openings
  k.win((X0 + XB) / 2, F + 1.72, ZBUMP, 0, 1.9, 1.5, { cols: 3, shutters: true });
  k.vent((X0 + XB) / 2, E + 0.72, ZBUMP);
  k.win(XB + 1.75, F + 1.72, ZF, 0, 1.5, 1.5, { cols: 2 });
  k.door(XM - 1.9, 0.26, ZF); k.sconce(XM - 0.85, 1.95, ZF);
  garageFront(k, XM, X1, ZG, F, E, three, true);
  k.win((XM + X1) / 2, E + 0.6, ZG, 0, 0.8, 0.8, { cols: 2, rows: 2, sill: false, lit: false });
  // stone wainscot on the bedroom wing
  k.box('stone', m.stone, XB - X0 + 0.1, 1.05, 0.1, (X0 + XB) / 2, 0, ZBUMP + 0.05);
  k.box('stone', m.stone, 0.1, 1.05, ZBUMP - ZF + 0.1, X0 - 0.05, 0, (ZF + ZBUMP) / 2);
  // sides
  k.win(X0, F + 1.7, 1.3, -Math.PI / 2, 1.3, 1.4); k.win(X0, F + 1.7, -2.6, -Math.PI / 2, 1.3, 1.4, { lit: false });
  k.win(X1, F + 1.75, -1.5, Math.PI / 2, 1.0, 1.0, { lit: false });
  // back
  k.win(-7, F + 1.7, ZB, Math.PI, 1.8, 1.5, { cols: 3 }); k.win(-2.2, F + 1.12, ZB, Math.PI, 2.4, 2.1, { rows: 1, sill: false });
  k.win(1.4, F + 1.7, ZB, Math.PI, 1.5, 1.5, { lit: false }); k.win(XM + gw / 2, F + 1.8, ZB, Math.PI, 1.2, 1.1);
  if (walkout) {
    const yL = -2.7;
    k.box('shell', m.siding, X1 - X0, 3.0, 0.12, (X0 + X1) / 2, yL, ZB - 0.06);
    k.win(XM + gw / 2, yL + 1.5, ZB - 0.12, Math.PI, 1.2, 1.0, { lit: false });
    k.win(-7, yL + 1.35, ZB - 0.12, Math.PI, 1.6, 1.3, { lit: false }); k.win(-2.2, yL + 1.1, ZB - 0.12, Math.PI, 2.4, 2.1, { rows: 1, sill: false });
    k.win(1.2, yL + 1.35, ZB - 0.12, Math.PI, 1.3, 1.3);
    const dx = -2.2, dw = 6.4, dd = 3.2;
    k.box('finish', m.deck, dw, 0.16, dd, dx, F - 0.22, ZB - dd / 2);
    for (const x of [dx - dw / 2 + 0.12, dx, dx + dw / 2 - 0.12]) k.box('finish', m.trim, 0.16, F - 0.22 - yL, 0.16, x, yL, ZB - dd + 0.1);
    for (const y of [F + 0.3, F + 0.62, F + 0.94]) {
      k.box('finish', m.dark, dw, 0.04, 0.04, dx, y, ZB - dd + 0.04);
      for (const s of [-1, 1]) k.box('finish', m.dark, 0.04, 0.04, dd, dx + s * (dw / 2 - 0.04), y, ZB - dd / 2);
    }
    for (const x of [dx - dw / 2 + 0.04, dx, dx + dw / 2 - 0.04]) k.box('finish', m.dark, 0.07, 1.05, 0.07, x, F - 0.06, ZB - dd + 0.04);
    k.box('flat', m.flat, dw + 0.6, 0.09, dd + 0.8, dx, yL, ZB - (dd + 0.8) / 2);
    // dormer
    const zf = ZF - 1.0, DW = 2.2, dy = E + 0.5, dh = 1.35;
    k.box('shell', m.siding, DW, dh, 2.0, -1.2, dy, zf - 1.0);
    k.gable({ cx: -1.2, cz: zf - 1.3, ye: dy + dh, L: 3.0, S: DW, pitch: 8 / 12, axis: 'z', ends: 'neg', oh: 0.25, rake: 0.25 });
    k.win(-1.2, dy + 0.78, zf, 0, 1.2, 0.85, { cols: 3, rows: 1, sill: false });
  } else {
    k.box('flat', m.flat, 5.2, 0.09, 3.6, -2.2, 0, ZB - 1.8);
  }
  // site
  drive(k, XM, X1, ZG);
  walk(k, XM - 1.9, PZ + 0.45, XM + 0.3);
  k.box('green', m.mulch, XB - X0 + 0.9, 0.07, 1.1, (X0 + XB) / 2 - 0.2, 0, ZBUMP + 0.6);
  k.box('green', m.mulch, XM - XB - 3.2, 0.07, 0.8, XB + (XM - XB - 3.2) / 2, 0, PZ + 0.4);
  for (const [x, s] of [[X0 + 0.7, 1.2], [X0 + 2.0, 0.9], [X0 + 3.3, 1.15], [X0 + 4.4, 0.85]]) k.shrub(x, ZBUMP + 0.65, s);
  for (const [x, s] of [[XB + 0.7, 0.9], [XB + 1.8, 1.1], [XB + 2.9, 0.85]]) k.shrub(x, PZ + 0.4, s);
  k.tree(-14.2, 6.0, 0.8, 3); k.tree(-12.2, -8.4, 1.4, 8); k.tree(11.2, -8.6, 1.2, 21); k.tree(13.3, 6.6, 0.8, 5);
  return { top: E + ((ZF - ZB) / 2) * pMain, E, ZG };
}

function buildTwoStory(k, o) {
  const m = k.m, three = o.garage === 3;
  const F = 0.3, H1 = 2.75, BAND = 0.3, H2 = 2.55, E1 = F + H1, E2 = E1 + BAND + H2, gw = three ? 9.4 : 6.3;
  const X0 = -7, XP = X0 + 4.4, XM = 2, X1 = XM + gw, ZB = -4.5, ZF = 3.5, ZP = 4.7, ZG = 5.5, ZGB = -3, CZ = (ZB + ZF) / 2;
  const pMain = 7 / 12, pProj = 9 / 12, pGar = (three ? 5 : 6.5) / 12, Y2 = E1 + BAND + 1.35;
  k.house.position.x = -(X0 + X1) / 2;
  k.lot();
  k.vol(X0, XM, ZB, ZF, F, E2 - F);
  k.vol(X0, XP, ZF - 0.05, ZP, F, E2 - F);
  k.vol(XM - 0.05, X1, ZGB, ZG, F, H1);
  k.box('finish', m.trim, XM - X0 + 0.06, 0.2, ZF - ZB + 0.06, (X0 + XM) / 2, E1 + 0.05, CZ);
  k.box('finish', m.trim, XP - X0 + 0.06, 0.2, ZP - ZF + 0.06, (X0 + XP) / 2, E1 + 0.05, (ZF + ZP) / 2);
  k.gable({ cx: (X0 + XM) / 2, cz: CZ, ye: E2, L: XM - X0, S: ZF - ZB, pitch: pMain });
  k.gable({ cx: (X0 + XP) / 2, cz: (ZP + CZ) / 2, ye: E2, L: ZP - CZ, S: XP - X0, pitch: pProj, axis: 'z', ends: 'neg' });
  k.gable({ cx: (XM + X1) / 2, cz: (ZG + ZGB) / 2, ye: E1, L: ZG - ZGB, S: X1 - XM, pitch: pGar, axis: 'z', ends: 'both' });
  // entry porch
  const PZ = 5.1;
  k.box('slab', m.concrete, XM - XP, 0.24, PZ - ZF, (XP + XM) / 2, 0, (ZF + PZ) / 2);
  k.box('slab', m.concrete, 1.7, 0.12, 0.45, (XP + XM) / 2 - 0.5, 0, PZ + 0.22);
  k.shed(XP - 0.1, XM + 0.1, ZF, PZ + 0.35, E1 + 0.3, 3.5 / 12);
  const beamY = E1 + 0.3 - (PZ - 0.15 - ZF) * (3.5 / 12) - 0.26;
  k.box('posts', m.trim, XM - XP, 0.24, 0.2, (XP + XM) / 2, beamY, PZ - 0.15);
  for (const x of [XP + 0.3, XM - 0.3]) k.column(x, PZ - 0.15, 0.24, beamY, true);
  // front openings
  const px = (X0 + XP) / 2, ex = (XP + XM) / 2;
  k.win(px, F + 1.72, ZP, 0, 1.9, 1.6, { cols: 3, shutters: true });
  k.win(px, Y2, ZP, 0, 1.9, 1.4, { cols: 3, shutters: true });
  k.vent(px, E2 + 0.75, ZP);
  k.door(ex - 0.5, 0.26, ZF); k.sconce(ex + 0.42, 1.95, ZF);
  k.win(ex + 1.35, F + 1.72, ZF, 0, 0.9, 1.5, { cols: 1 });
  k.win(ex - 1.1, Y2, ZF, 0, 1.0, 1.4, { cols: 2 }); k.win(ex + 1.1, Y2, ZF, 0, 1.0, 1.4, { cols: 2, lit: false });
  garageFront(k, XM, X1, ZG, F, E1, three, true);
  k.win((XM + X1) / 2, E1 + 0.6, ZG, 0, 0.8, 0.8, { sill: false, lit: false });
  k.box('stone', m.stone, XP - X0 + 0.1, 1.05, 0.1, px, 0, ZP + 0.05);
  k.box('stone', m.stone, 0.1, 1.05, ZP - ZF + 0.1, X0 - 0.05, 0, (ZF + ZP) / 2);
  // sides
  for (const [z, lit] of [[1.2, true], [-2.4, false]]) { k.win(X0, F + 1.7, z, -Math.PI / 2, 1.2, 1.4, { lit }); k.win(X0, Y2, z, -Math.PI / 2, 1.2, 1.3, { lit: !lit }); }
  k.win(X1, F + 1.75, 0.8, Math.PI / 2, 1.0, 1.0, { lit: false });
  k.win(XM, Y2 + 0.25, -3.75, Math.PI / 2, 0.9, 0.9, { lit: true, sill: false });
  k.win(XM, Y2, 0.6, Math.PI / 2, 1.1, 1.3, { lit: false });
  // back
  k.win(-5, F + 1.7, ZB, Math.PI, 1.6, 1.5, { cols: 3 }); k.win(-1.3, F + 1.12, ZB, Math.PI, 2.4, 2.1, { rows: 1, sill: false });
  k.win(-5, Y2, ZB, Math.PI, 1.4, 1.3, { lit: false }); k.win(-2.4, Y2, ZB, Math.PI, 1.0, 1.3); k.win(0.3, Y2, ZB, Math.PI, 1.4, 1.3, { lit: false });
  k.win(XM + gw / 2, F + 1.8, ZGB, Math.PI, 1.2, 1.1, { lit: false });
  k.box('flat', m.flat, 5.2, 0.09, 3.6, -1.3, 0, ZB - 1.8);
  // site
  drive(k, XM, X1, ZG);
  walk(k, ex - 0.5, PZ + 0.45, XM + 0.3);
  k.box('green', m.mulch, XP - X0 + 0.9, 0.07, 1.1, px - 0.2, 0, ZP + 0.6);
  for (const [x, s] of [[X0 + 0.6, 1.2], [X0 + 1.9, 0.9], [X0 + 3.1, 1.1], [X0 + 4.1, 0.85]]) k.shrub(x, ZP + 0.65, s);
  k.tree(-13.6, 6.2, 0.85, 4); k.tree(-12.2, -8.4, 1.45, 9); k.tree(11.4, -8.6, 1.2, 23); k.tree(13.2, 6.8, 0.8, 6);
  return { top: E2 + ((ZF - ZB) / 2) * pMain, E: E2, ZG };
}

// ---------- framing (build sequence only) ----------
function addFraming(k) {
  const m = k.m, studs = [];
  for (const f of k.frames) {
    const edges = [[f.x0, f.z0, f.x1, f.z0], [f.x0, f.z1, f.x1, f.z1], [f.x0, f.z0, f.x0, f.z1], [f.x1, f.z0, f.x1, f.z1]];
    for (const [ax, az, bx, bz] of edges) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(len / 0.6));
      for (let i = 0; i <= n; i++) studs.push([ax + ((bx - ax) * i) / n, f.y0, az + ((bz - az) * i) / n, f.h]);
      for (const y of [f.y0, f.y0 + f.h - 0.09]) {
        const horiz = Math.abs(bx - ax) > 0.01;
        k.box('frame', m.lumber, horiz ? len : 0.14, 0.09, horiz ? 0.14 : len, (ax + bx) / 2, y, (az + bz) / 2);
      }
    }
  }
  const sg = new THREE.BoxGeometry(0.09, 1, 0.14); sg.translate(0, 0.5, 0);
  const inst = new THREE.InstancedMesh(sg, m.lumber, studs.length), d = new THREE.Object3D();
  studs.forEach(([x, y, z, h], i) => { d.position.set(x, y, z); d.scale.set(1, h, 1); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  k.reg(inst, 'frame');
  for (const gb of k.gables) {
    const a = Math.atan(gb.pitch), rise = (gb.S / 2) * gb.pitch, sl = gb.S / 2 / Math.cos(a), n = Math.max(2, Math.round(gb.L / 1.1));
    for (let i = 0; i <= n; i++) {
      const t = new THREE.Group(), u = -gb.L / 2 + (gb.L * i) / n;
      for (const s of [1, -1]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, sl), m.lumber2);
        r.position.set(0, rise / 2, (s * gb.S) / 4); r.rotation.x = s * a; t.add(r);
      }
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, gb.S), m.lumber2); c.position.y = 0.07; t.add(c);
      const kp = new THREE.Mesh(new THREE.BoxGeometry(0.07, rise, 0.1), m.lumber2); kp.position.y = rise / 2; t.add(kp);
      const h = new THREE.Group(); h.position.set(gb.cx, gb.ye, gb.cz); if (gb.axis === 'z') h.rotation.y = Math.PI / 2;
      t.position.x = u; h.add(t); k.house.add(h);
      t.traverse((cc) => { if (cc.isMesh) cc.castShadow = true; });
      (k.layers.truss || (k.layers.truss = [])).push(t);
    }
  }
  // survey stakes and string lines
  for (const f of k.frames) {
    if (f.y0 > 1) continue;
    for (const [x, z] of [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]]) {
      const g = new THREE.Group(), gy = k.gy(z, x) + k.house.position.y, hh = 0.8 - gy;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, hh, 0.07), m.lumber2); st.position.y = hh / 2;
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.26), m.flag); fl.position.set(0, hh - 0.06, 0.14);
      g.add(st, fl); g.position.set(x, gy, z); k.reg(g, 'stakes');
    }
    k.box('stakes', m.string, f.x1 - f.x0, 0.025, 0.025, (f.x0 + f.x1) / 2, 0.6, f.z0);
    k.box('stakes', m.string, f.x1 - f.x0, 0.025, 0.025, (f.x0 + f.x1) / 2, 0.6, f.z1);
    k.box('stakes', m.string, 0.025, 0.025, f.z1 - f.z0, f.x0, 0.6, (f.z0 + f.z1) / 2);
    k.box('stakes', m.string, 0.025, 0.025, f.z1 - f.z0, f.x1, 0.6, (f.z0 + f.z1) / 2);
  }
}

// ---------- Oak Run model home, 14960 S Red Bird St, on its surveyed lot ----------
// Frame: origin at the address point, +x along the front of the house (azimuth 26.8 deg), +z toward the street.
// Terrain: USGS 3DEP 1 m lidar DEM sampled every 2 m (cm above 319.46 m). Lot outline: City of Olathe parcel layer.
const DEM = { x0: -16, z0: -32, step: 2, nx: 18, nz: 32, datum: 1.33, v: [
  19, 21, 22, 24, 28, 32, 34, 41, 48, 56, 64, 76, 91, 108, 124, 154, 177, 207,
  18, 20, 23, 22, 24, 29, 31, 38, 46, 53, 60, 69, 80, 97, 120, 147, 173, 196,
  18, 19, 21, 21, 20, 24, 27, 32, 40, 51, 58, 64, 78, 93, 118, 142, 167, 185,
  18, 16, 14, 13, 18, 25, 27, 28, 34, 43, 54, 61, 76, 89, 112, 136, 160, 173,
  14, 11, 10, 13, 18, 23, 26, 29, 32, 38, 46, 52, 64, 76, 92, 101, 125, 147,
  7, 10, 9, 11, 15, 18, 23, 30, 36, 37, 43, 46, 51, 59, 68, 83, 96, 116,
  5, 8, 11, 11, 15, 20, 21, 25, 30, 36, 43, 46, 49, 53, 61, 75, 86, 103,
  0, 5, 10, 10, 16, 19, 21, 28, 31, 36, 43, 47, 52, 56, 62, 76, 88, 104,
  5, 9, 12, 13, 16, 20, 22, 29, 36, 42, 50, 58, 62, 63, 65, 79, 90, 110,
  8, 14, 15, 14, 19, 22, 25, 29, 36, 47, 57, 66, 73, 73, 72, 84, 106, 118,
  12, 18, 20, 17, 20, 22, 27, 32, 39, 49, 61, 75, 86, 83, 81, 88, 113, 134,
  17, 18, 20, 19, 22, 25, 31, 37, 44, 51, 62, 79, 98, 99, 91, 102, 133, 157,
  22, 18, 18, 21, 24, 27, 32, 36, 41, 50, 65, 83, 108, 111, 101, 107, 142, 168,
  25, 22, 21, 21, 25, 32, 33, 38, 52, 71, 81, 98, 117, 120, 112, 119, 148, 170,
  27, 28, 26, 27, 32, 37, 38, 47, 68, 87, 109, 127, 139, 131, 120, 123, 146, 168,
  31, 33, 31, 31, 38, 43, 48, 67, 85, 104, 120, 133, 140, 142, 125, 127, 147, 164,
  32, 37, 47, 47, 57, 58, 61, 74, 89, 109, 124, 135, 137, 141, 129, 126, 141, 156,
  33, 43, 58, 61, 70, 79, 80, 84, 98, 117, 129, 133, 134, 137, 130, 128, 140, 148,
  34, 48, 66, 76, 91, 117, 112, 101, 107, 120, 128, 129, 134, 139, 130, 129, 135, 139,
  40, 57, 73, 87, 101, 125, 124, 123, 125, 128, 128, 128, 133, 138, 130, 125, 129, 134,
  45, 60, 75, 88, 106, 114, 119, 122, 130, 127, 128, 127, 125, 127, 122, 119, 124, 130,
  52, 63, 77, 85, 99, 103, 106, 108, 113, 113, 117, 115, 116, 119, 114, 115, 118, 122,
  51, 61, 72, 75, 86, 85, 89, 93, 97, 101, 101, 104, 104, 109, 106, 107, 111, 115,
  43, 51, 60, 58, 63, 67, 72, 78, 79, 83, 84, 88, 87, 95, 95, 98, 101, 106,
  37, 43, 47, 49, 51, 55, 58, 63, 65, 71, 74, 76, 75, 81, 85, 88, 92, 95,
  28, 35, 37, 40, 43, 51, 52, 57, 56, 55, 59, 60, 64, 71, 79, 77, 82, 83,
  21, 23, 26, 30, 33, 35, 37, 41, 44, 49, 52, 53, 60, 62, 64, 66, 70, 73,
  26, 28, 29, 31, 34, 38, 41, 42, 48, 52, 56, 60, 63, 64, 64, 68, 73, 75,
  26, 26, 31, 32, 35, 39, 43, 46, 48, 51, 57, 60, 62, 66, 68, 69, 74, 78,
  24, 25, 29, 31, 33, 36, 39, 42, 46, 49, 52, 55, 58, 61, 64, 67, 70, 75,
  23, 24, 26, 29, 33, 34, 39, 39, 41, 45, 49, 54, 56, 59, 61, 65, 69, 73,
  34, 29, 30, 36, 38, 41, 46, 42, 42, 47, 56, 63, 66, 70, 74, 75, 78, 81] };
function demY(x, z) {
  const fx = (x - DEM.x0) / DEM.step, fz = (z - DEM.z0) / DEM.step, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const g = (i, j) => DEM.v[clamp(j, 0, DEM.nz - 1) * DEM.nx + clamp(i, 0, DEM.nx - 1)];
  const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const row = (dj) => cr(g(ix - 1, iz + dj), g(ix, iz + dj), g(ix + 1, iz + dj), g(ix + 2, iz + dj), tx);
  return cr(row(-1), row(0), row(1), row(2), tz) / 100 - DEM.datum;
}
// parcel outline carried out to the street, counter-clockwise in (x, z)
const LOT = [[-10.05, -29.09], [11.26, -21.88], [13.88, 15.42], [14.34, 22], [-12.31, 22], [-12.04, 15.63], [-10.67, -16.27]];
const SITE = { bx0: -13.5, bz0: -30.5, W: 29, D: 53.5, S: 36, bottom: -3.9 };
const lotX = (z, side) => { // x of the left (0) or right (1) lot line at depth z
  const pts = side ? [LOT[1], LOT[2], LOT[3]] : [LOT[0], LOT[6], LOT[5], LOT[4]];
  for (let i = 0; i < pts.length - 1; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[i + 1]; if (z >= Math.min(z1, z2) && z <= Math.max(z1, z2)) return x1 + ((x2 - x1) * (z - z1)) / (z2 - z1); }
  return side ? 14 : -12;
};

let SITE_TEX = null;
function sitePlan() {
  if (SITE_TEX) return SITE_TEX;
  const { bx0, bz0, W, D, S } = SITE, c = document.createElement('canvas'); c.width = W * S; c.height = D * S;
  const g = c.getContext('2d'), X = (x) => (x - bx0) * S, Z = (z) => (z - bz0) * S, r = rng(41);
  const speckle = (x0, z0, x1, z1, n, lightRGB, darkRGB, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() > 0.5 ? lightRGB : darkRGB},${a * (0.4 + r())})`; g.fillRect(X(x0 + r() * (x1 - x0)), Z(z0 + r() * (z1 - z0)), 1 + r() * 2, 1 + r() * 3); } };
  // lawn with mowing stripes
  g.fillStyle = '#688646'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 9; i++) { const gx = X(bx0 + r() * W), gz = Z(bz0 + r() * D), rad = (4 + r() * 7) * S, gr = g.createRadialGradient(gx, gz, 0, gx, gz, rad); gr.addColorStop(0, i % 2 ? 'rgba(120,150,70,.16)' : 'rgba(40,70,30,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(gx - rad, gz - rad, rad * 2, rad * 2); }
  g.save(); g.translate(c.width / 2, c.height / 2); g.rotate(-0.42);
  for (let i = -70; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,220,.032)' : 'rgba(0,25,0,.04)'; g.fillRect(-3000, i * 0.56 * S, 6000, 0.56 * S); }
  g.restore();
  speckle(bx0, bz0, bx0 + W, bz0 + D, 90000, '225,235,170', '20,45,15', 0.07);
  // soft contact shade around the house, deck and planting
  g.save(); g.shadowColor = 'rgba(8,16,6,.42)'; g.shadowBlur = 0.9 * S; g.fillStyle = '#3d2f25';
  g.fillRect(X(-6.3), Z(-6.6), 12 * S, 12.5 * S); g.fillRect(X(5.6), Z(-1.2), 3.3 * S, 6.6 * S); g.fillRect(X(-2.9), Z(-10.4), 5.7 * S, 4 * S);
  g.restore();
  for (const [x, z, rad, a] of [[-7.2, 6.5, 2.7, 0.5], [-6.4, 12.2, 1.2, 0.3], [9.8, 5, 1.3, 0.3]]) { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * S); gr.addColorStop(0, `rgba(8,16,6,${a})`); gr.addColorStop(1, 'rgba(8,16,6,0)'); g.fillStyle = gr; g.fillRect(X(x - rad), Z(z - rad), rad * 2 * S, rad * 2 * S); }
  // mulch beds
  const mulch = (draw) => { g.beginPath(); draw(); g.closePath(); g.fillStyle = '#4a372a'; g.fill(); g.save(); g.clip(); speckle(bx0, bz0, bx0 + W, bz0 + D, 26000, '120,90,70', '25,15,10', 0.3); g.restore(); g.lineWidth = 3; g.strokeStyle = 'rgba(30,25,15,.5)'; g.stroke(); };
  mulch(() => { g.moveTo(X(-6.3), Z(-3)); g.lineTo(X(-7.5), Z(-3)); g.lineTo(X(-7.8), Z(3.4)); g.bezierCurveTo(X(-10.5), Z(4.2), X(-10.4), Z(9.1), X(-7.2), Z(9)); g.bezierCurveTo(X(-5.4), Z(9), X(-4.3), Z(7.7), X(-2.3), Z(7.7)); g.lineTo(X(-2.3), Z(5.9)); g.lineTo(X(-6.3), Z(5.9)); });
  mulch(() => { g.ellipse(X(-6.4), Z(12.2), 1.25 * S, 2.0 * S, 0.25, 0, 6.2832); });
  mulch(() => { g.moveTo(X(8.95), Z(3.2)); g.bezierCurveTo(X(11.2), Z(3.2), X(11.2), Z(6.9), X(9), Z(6.9)); });
  // street, gutter, curb, sidewalk
  g.fillStyle = '#5b5e61'; g.fillRect(0, Z(20.3), c.width, c.height - Z(20.3)); speckle(bx0, 20.3, bx0 + W, bz0 + D, 9000, '150,150,150', '25,25,25', 0.16);
  g.fillStyle = '#b6b4ad'; g.fillRect(0, Z(19.95), c.width, 0.4 * S);
  g.fillStyle = '#cdcbc4'; g.fillRect(0, Z(19.75), c.width, 0.2 * S);
  const conc = (x0, z0, x1, z1) => speckle(x0, z0, x1, z1, Math.round((x1 - x0) * (z1 - z0) * 55), '255,255,250', '60,58,52', 0.09);
  g.fillStyle = '#cbc9c1'; g.fillRect(0, Z(16), c.width, 1.5 * S); conc(bx0, 16, bx0 + W, 17.5);
  g.strokeStyle = 'rgba(40,38,34,.3)'; g.lineWidth = 2; for (let x = -12.9; x < 15; x += 1.5) { g.beginPath(); g.moveTo(X(x), Z(16)); g.lineTo(X(x), Z(17.5)); g.stroke(); }
  // driveway, apron and the pad at the porch steps
  g.beginPath(); g.moveTo(X(-0.8), Z(5.6)); g.lineTo(X(5.72), Z(5.6)); g.lineTo(X(5.72), Z(5.2)); g.lineTo(X(8.9), Z(5.2)); g.lineTo(X(8.95), Z(9.8));
  g.bezierCurveTo(X(8.95), Z(12.7), X(6.5), Z(13.6), X(6.35), Z(16)); g.lineTo(X(6.35), Z(17.5)); g.lineTo(X(7.1), Z(19.75)); g.lineTo(X(-1.5), Z(19.75)); g.lineTo(X(-0.8), Z(17.5)); g.lineTo(X(-0.8), Z(7.5)); g.lineTo(X(-2.3), Z(7.5)); g.lineTo(X(-2.3), Z(5.6)); g.closePath();
  g.fillStyle = '#d5d3cb'; g.fill(); g.save(); g.clip(); conc(-2.4, 5.2, 9.2, 19.8);
  const stain = g.createLinearGradient(0, Z(5.6), 0, Z(9)); stain.addColorStop(0, 'rgba(60,55,45,.16)'); stain.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = stain; g.fillRect(X(-1), Z(5.2), 11 * S, 4 * S);
  g.strokeStyle = 'rgba(40,38,34,.34)'; g.lineWidth = 2.5;
  for (const [x0, z0, x1, z1] of [[3.1, 5.6, 3.1, 16], [-0.8, 9.2, 9, 9.2], [-0.8, 12.6, 9, 12.6], [-0.8, 16, 7, 16], [-1.5, 17.5, 7.2, 17.5], [5.72, 5.2, 5.72, 9.2], [-0.8, 5.6, -0.8, 7.5]]) { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true;
  return (SITE_TEX = t);
}

let DIRT_TEX = null;
function dirtPlan(finished) {
  if (DIRT_TEX) return DIRT_TEX;
  const { bx0, bz0, S } = SITE, src = finished.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'), r = rng(77), X = (x) => (x - bx0) * S, Z = (z) => (z - bz0) * S;
  const dots = (n, light, dark, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() > 0.5 ? light : dark},${a * (0.5 + r())})`; g.fillRect(r() * c.width, r() * c.height, 1 + r() * 3, 1 + r() * 3); } };
  // the lot before the build: rough grass
  g.fillStyle = '#858c6b'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 14; i++) { const gx = r() * c.width, gz = r() * c.height, rad = (3 + r() * 6) * S, gr = g.createRadialGradient(gx, gz, 0, gx, gz, rad); gr.addColorStop(0, i % 2 ? 'rgba(160,160,118,.26)' : 'rgba(82,96,66,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(gx - rad, gz - rad, rad * 2, rad * 2); }
  dots(80000, '206,204,160', '50,62,40', 0.08);
  // a graded pad for the house, and a gravel entrance from the street
  const pad = () => { g.beginPath(); g.moveTo(X(-7.2), Z(-9.6)); g.lineTo(X(9.8), Z(-9.6)); g.quadraticCurveTo(X(10.9), Z(-9.6), X(10.9), Z(-8.5)); g.lineTo(X(10.9), Z(6.6)); g.quadraticCurveTo(X(10.9), Z(7.8), X(9.8), Z(7.8)); g.lineTo(X(6.3), Z(7.8)); g.lineTo(X(6.6), Z(19.75)); g.lineTo(X(-0.9), Z(19.75)); g.lineTo(X(-0.6), Z(7.8)); g.lineTo(X(-7.2), Z(7.8)); g.quadraticCurveTo(X(-8.4), Z(7.8), X(-8.4), Z(6.6)); g.lineTo(X(-8.4), Z(-8.5)); g.quadraticCurveTo(X(-8.4), Z(-9.6), X(-7.2), Z(-9.6)); g.closePath(); };
  g.save(); g.shadowColor = '#a39883'; g.shadowBlur = 0.9 * S; g.fillStyle = '#a39883'; pad(); g.fill(); g.restore();
  g.save(); pad(); g.clip(); dots(26000, '214,205,186', '70,60,46', 0.09); g.restore();
  g.strokeStyle = 'rgba(70,60,46,.2)'; g.lineWidth = 0.3 * S; g.lineCap = 'round';
  for (const dx of [0, 1.9]) { g.beginPath(); g.moveTo(X(1.9 + dx), Z(19.6)); g.bezierCurveTo(X(2.0 + dx), Z(14), X(2.6 + dx), Z(10), X(2.3 + dx), Z(6.6)); g.stroke(); }
  // keep the street, curb and gutter from the finished plan
  g.drawImage(src, 0, Z(19.75), c.width, c.height - Z(19.75), 0, Z(19.75), c.width, c.height - Z(19.75));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return (DIRT_TEX = t);
}
function site(k) {
  const m = k.m, { bx0, bz0, W, D, bottom } = SITE, tex = sitePlan();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }); k.own.push(mat);
  const planes = LOT.map(([x, z], i) => { const [x2, z2] = LOT[(i + 1) % LOT.length], l = Math.hypot(x2 - x, z2 - z), nx = -(z2 - z) / l, nz = (x2 - x) / l; return { nx, nz, c: -(nx * x + nz * z) }; });
  const clip = (poly) => { for (const pl of planes) { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = pl.nx * a[0] + pl.nz * a[1] + pl.c, db = pl.nx * b[0] + pl.nz * b[1] + pl.c; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } poly = out; if (poly.length < 3) return []; } return poly; };
  const P = [], U = [], N = [], st = 0.5, put = ([x, z]) => { P.push(x, demY(x, z), z); U.push((x - bx0) / W, (z - bz0) / D); const gx = (demY(x + 0.3, z) - demY(x - 0.3, z)) / 0.6, gz = (demY(x, z + 0.3) - demY(x, z - 0.3)) / 0.6, l = Math.hypot(gx, 1, gz); N.push(-gx / l, 1 / l, -gz / l); };
  for (let x = bx0; x < bx0 + W; x += st) for (let z = bz0; z < bz0 + D; z += st) { const poly = clip([[x, z], [x, z + st], [x + st, z + st], [x + st, z]]); for (let i = 1; i < poly.length - 1; i++) { put(poly[0]); put(poly[i]); put(poly[i + 1]); } }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const ground = new THREE.Mesh(geo, mat); ground.receiveShadow = true; k.root.add(ground); (k.layers.lot = k.layers.lot || []).push(ground);
  if (k.building) { // graded dirt that the finished yard wipes over
    k.dirtPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
    const dm = new THREE.MeshStandardMaterial({ map: dirtPlan(tex), roughness: 1, clippingPlanes: k.dirtPlanes, clipIntersection: true }); k.own.push(dm);
    const dg = geo.clone(); dg.translate(0, 0.02, 0);
    const dirt = new THREE.Mesh(dg, dm); dirt.receiveShadow = true; k.root.add(dirt); k.layers.dirt = [dirt];
  }
  // soil sides follow the surveyed surface along each lot line
  const pos = [], uvs = [], nor = []; let run = 0;
  LOT.forEach(([x, z], i) => {
    const [x2, z2] = LOT[(i + 1) % LOT.length], len = Math.hypot(x2 - x, z2 - z), n = Math.ceil(len / 0.5), ox = (z2 - z) / len, oz = -(x2 - x) / len;
    for (let j = 0; j < n; j++) {
      const a = j / n, b = (j + 1) / n, ax = x + (x2 - x) * a, az = z + (z2 - z) * a, bx = x + (x2 - x) * b, bz = z + (z2 - z) * b;
      const ya = demY(ax, az), yb = demY(bx, bz), ua = run + len * a, ub = run + len * b;
      pos.push(ax, ya, az, bx, yb, bz, ax, bottom, az, bx, yb, bz, bx, bottom, bz, ax, bottom, az);
      uvs.push(ua, 0, ub, 0, ua, bottom - ya, ub, 0, ub, bottom - yb, ua, bottom - ya);
      for (let q = 0; q < 6; q++) nor.push(ox, 0, oz);
    }
    run += len;
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const skirt = new THREE.Mesh(sg, m.soil); skirt.castShadow = true; skirt.receiveShadow = true; k.root.add(skirt);
  // raised curb, dropped at the driveway apron
  const pts = []; for (let x = lotX(19.85, 0) + 0.02; x <= lotX(19.85, 1) - 0.02; x += 0.4) pts.push([x, 19.85, x > -1.9 && x < 7.5 ? 0.025 : 0.13]);
  ribbon(k, pts, 0.2, m.concrete);
  // the neighbour's privacy fence on the rear line
  const A = [-9.75, -28.72], B = [10.98, -21.72], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nseg = Math.round(L / 2.4), ang = -Math.atan2(B[1] - A[1], B[0] - A[0]);
  for (let i = 0; i <= nseg; i++) {
    const fx = A[0] + ((B[0] - A[0]) * i) / nseg, fz = A[1] + ((B[1] - A[1]) * i) / nseg, y = demY(fx, fz);
    k.box('lot', m.fence, 0.11, 1.95, 0.11, fx, y - 0.1, fz, k.root);
    if (i < nseg) { const mx = fx + (B[0] - A[0]) / nseg / 2, mz = fz + (B[1] - A[1]) / nseg / 2, pn = k.box('lot', m.fence, L / nseg, 1.75, 0.04, mx, demY(mx, mz) + 0.02, mz, k.root); pn.rotation.y = ang; }
  }
}
function ribbon(k, pts, w, mat) {
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1, h1] = pts[i], [x2, z2, h2] = pts[i + 1], y1 = demY(x1, z1), y2 = demY(x2, z2), a = w / 2;
    const tl1 = [x1, y1 + h1, z1 - a], tr1 = [x1, y1 + h1, z1 + a], tl2 = [x2, y2 + h2, z2 - a], tr2 = [x2, y2 + h2, z2 + a];
    quad(tl1, tr1, tr2, tl2); quad(tr1, [x1, y1 - 0.1, z1 + a], [x2, y2 - 0.1, z2 + a], tr2); quad([x1, y1 - 0.1, z1 - a], tl1, tl2, [x2, y2 - 0.1, z2 - a]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const me = new THREE.Mesh(g, mat); me.castShadow = me.receiveShadow = true; k.root.add(me); return me;
}
// One roof plane as a slab. P: corner points of the underside, first edge is the eave. Edges listed in `trim` get white fascia.
function roofFace(k, P, trim = [0], T = 0.16) {
  const v = P.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const n = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize(); if (n.y < 0) n.negate();
  const e = v[1].clone().sub(v[0]).normalize(), s = new THREE.Vector3().crossVectors(n, e).normalize(), top = v.map((p) => p.clone().addScaledVector(n, T));
  const tri = (out, a, b, c, want) => { const fn = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)); if (fn.dot(want) < 0) out.push(a, c, b); else out.push(a, b, c); };
  const shingle = [], white = [], cen = v.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / v.length), down = n.clone().negate();
  for (let i = 1; i < v.length - 1; i++) { tri(shingle, top[0], top[i], top[i + 1], n); tri(white, v[0], v[i], v[i + 1], down); }
  for (let i = 0; i < v.length; i++) { const j = (i + 1) % v.length, out = v[i].clone().add(v[j]).multiplyScalar(0.5).sub(cen), list = trim.includes(i) ? white : shingle; out.addScaledVector(n, -out.dot(n)); tri(list, v[i], v[j], top[j], out); tri(list, v[i], top[j], top[i], out); }
  const mk = (list, mat) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(list.length * 3), uv = new Float32Array(list.length * 2);
    list.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); uv.set([p.dot(e), p.dot(s)], i * 2); });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
    k.reg(new THREE.Mesh(g, mat), 'roof');
  };
  mk(shingle, k.m.roof); mk(white, k.m.soffit);
}

function buildModelHome(k, o) {
  const m = k.m, FF = 0.45, H1 = 2.75, BAND = 0.35, F2 = FF + H1 + BAND, H2 = 2.5, E2 = F2 + H2;
  const XL = -6.3, XR = 5.7, ZB = -6.6, ZF2 = 4.6, ZP = 4.2, ZG = 5.9, XG = -1.05, XW = 8.9, ZW = 5.4, ZWB = -1.2, CX = (XL + XR) / 2;
  k.ground = demY; site(k);
  // foundations and slabs
  k.box('slab', m.concrete, XR - XL - 0.06, FF + 3.58, ZP - ZB - 0.03, CX, -3.6, (ZB + ZP) / 2);
  k.box('slab', m.concrete, XR - XG - 0.06, 3.6, ZG - ZP, (XG + XR) / 2, -3.6, (ZP + ZG) / 2 - 0.03);
  k.box('slab', m.concrete, XW - XR, 3.6, ZW - ZWB - 0.06, (XR + XW) / 2 - 0.03, -3.6, (ZWB + ZW) / 2);
  k.box('slab', m.concrete, XG - XL, 4.0, ZG - ZP, (XL + XG) / 2, -3.6, (ZP + ZG) / 2);
  for (let i = 0; i < 3; i++) k.box('slab', m.concrete, 1.8, 0.135 * (3 - i), 0.34, -2.0, -0.02, ZG + 0.17 + i * 0.34);
  // walls
  k.box('shell', m.siding, XR - XL, F2 - 0.15, ZP - ZB, CX, 0.15, (ZB + ZP) / 2);
  k.box('shell', m.siding, XR - XG, 3.33, ZG - ZP + 0.05, (XG + XR) / 2, 0.02, (ZP + ZG) / 2 - 0.025);
  k.box('shell', m.siding, XW - XR + 0.05, 2.98, ZW - ZWB, (XR + XW) / 2 - 0.025, 0.02, (ZWB + ZW) / 2);
  k.box('shell', m.siding, XR - XL, H2, ZF2 - ZB, CX, F2, (ZB + ZF2) / 2);
  const bays = [[-4.15, 3.7], [1.0, 3.8]];
  for (const [bx, bw] of bays) {
    k.box('shell', m.siding, bw, H2, 0.65, bx, F2, ZF2 + 0.3);
    k.gable({ cx: bx, cz: (ZF2 + 0.65 + 1.5) / 2, ye: E2, L: ZF2 + 0.65 - 1.5, S: bw, pitch: 9 / 12, axis: 'z', ends: 'neg', endMat: m.shake, oh: 0.35, rake: 0.35 });
    for (const s of [-1, 1]) k.box('finish', m.trim, 0.16, H2, 0.16, bx + (s * bw) / 2, F2, ZF2 + 0.62);
    k.box('finish', m.trim, bw + 0.1, 0.22, 0.1, bx, E2 - 0.22, ZF2 + 0.66);
  }
  k.box('finish', m.trim, XR - XL + 0.08, 0.22, ZF2 - ZB + 0.08, CX, F2 - 0.11, (ZB + ZF2) / 2);
  for (const [x, z] of [[XL, ZB], [XR, ZB], [XR, ZF2], [XL, ZF2]]) k.box('finish', m.trim, 0.17, H2, 0.17, x, F2, z);
  for (const [x, z, y0, h] of [[XL, ZB, 0.15, F2 - 0.26], [XR, ZB, 0.15, F2 - 0.26], [XG, ZG, 0.04, 3.3], [XR, ZG, 0.04, 3.3], [XW, ZW, 0.04, 2.95], [XW, ZWB, 0.04, 2.95]]) k.box('finish', m.trim, 0.17, h, 0.17, x, y0, z);
  k.frames.push({ x0: XL, x1: XR, z0: ZB, z1: ZP, y0: FF, h: H1 + BAND }, { x0: XG, x1: XR, z0: ZP, z1: ZG, y0: 0.02, h: 3.33 }, { x0: XR, x1: XW, z0: ZWB, z1: ZW, y0: 0.02, h: 2.98 }, { x0: XL, x1: XR, z0: ZB, z1: ZF2, y0: F2, h: H2 });
  k.gables.unshift({ cx: CX, cz: (ZB + ZF2) / 2, ye: E2, L: XR - XL, S: ZF2 - ZB, pitch: 0.5, axis: 'x' });
  // main roof: gable end on the left, hip on the right
  const oh = 0.45, yE = E2 - oh * 0.5, zr = (ZB + ZF2) / 2, yr = E2 + ((ZF2 - ZB) / 2) * 0.5, x0 = XL - 0.35, x1 = XR + oh, zf = ZF2 + oh, zb = ZB - oh, xb = 2.6;
  roofFace(k, [[x0, yE, zf], [x1, yE, zf], [xb, yr, zr], [x0, yr, zr]], [0, 3]);
  roofFace(k, [[x1, yE, zb], [x0, yE, zb], [x0, yr, zr], [xb, yr, zr]], [0, 1]);
  roofFace(k, [[x1, yE, zf], [x1, yE, zb], [xb, yr, zr]]);
  k.box('roof', m.roof, xb - x0 + 0.2, 0.1, 0.42, (x0 + xb) / 2, yr + 0.1, zr);
  k.box('roof', m.soffit, x1 - x0 - 0.1, 0.1, zf - zb - 0.1, (x0 + x1) / 2, yE - 0.02, (zf + zb) / 2);
  const tri = new THREE.Shape(); tri.moveTo(-(ZF2 - ZB) / 2, 0); tri.lineTo((ZF2 - ZB) / 2, 0); tri.lineTo(0, yr - E2); tri.closePath();
  const eg = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }); eg.translate(0, 0, -0.06); eg.rotateY(Math.PI / 2); worldUV(eg);
  const gw = new THREE.Mesh(eg, m.siding); gw.position.set(XL + 0.06, E2, zr); k.reg(gw, 'shell');
  for (const x of [-4.6, -2.9, -1.2, 0.5]) k.box('finish', m.dark, 0.3, 0.14, 0.3, x, yr - 0.52, zr - 1.3);
  // gutters and downspouts
  k.box('finish', m.trim, x1 - x0, 0.11, 0.12, (x0 + x1) / 2, yE + 0.02, zb - 0.06);
  for (const [a, b] of [[-2.25, -0.95], [2.95, x1]]) k.box('finish', m.trim, b - a, 0.11, 0.12, (a + b) / 2, yE + 0.02, zf + 0.06);
  for (const [x, z, y0, y1] of [[XL - 0.07, ZB + 0.12, -1.1, yE], [XR + 0.07, ZB + 0.12, -0.5, yE], [XG - 0.07, ZG - 0.14, 0.42, 3.3], [XW + 0.07, ZW - 0.14, 0.05, 2.8]]) k.box('finish', m.trim, 0.08, y1 - y0, 0.08, x, y0, z);
  // skirt roof across the front, between the floors
  k.shed(x0, XR + 0.1, ZF2, 6.38, F2 + 0.62, 0.47);
  k.box('finish', m.trim, XR + 0.1 - x0, 0.11, 0.12, (x0 + XR + 0.1) / 2, 3.36, 6.42);
  // third-car wing roof, hipped against the house
  const we = 2.8, wt = 4.55, wx = XW + 0.4, wzf = ZW + 0.4, wzb = ZWB - 0.4, wa = 2.1;
  roofFace(k, [[wx, we, wzf], [wx, we, wzb], [XR, wt, wa]]); roofFace(k, [[XR, we, wzf], [wx, we, wzf], [XR, wt, wa]]); roofFace(k, [[wx, we, wzb], [XR, we, wzb], [XR, wt, wa]]);
  k.box('roof', m.soffit, wx - XR, 0.1, wzf - wzb - 0.1, (XR + wx) / 2, we - 0.02, (wzf + wzb) / 2);
  // porch
  k.box('posts', m.trim, XG - XL, 0.26, 0.22, (XL + XG) / 2, 3.08, ZG - 0.16);
  k.box('posts', m.trim, XG - XL, 0.1, ZG - ZP, (XL + XG) / 2, 3.24, (ZP + ZG) / 2);
  for (const x of [XL + 0.2, -3.0]) k.column(x, ZG - 0.16, 0.4, 3.08, false);
  k.win(-4.6, FF + 1.5, ZP, 0, 1.8, 1.55, { cols: 2, shutters: true });
  k.door(-1.95, FF, ZP, true, [0.56, 1.05, 1.42]);
  k.box('stone', m.stone, 3.2, 0.95, 0.1, -4.7, 0.4, ZP + 0.05);
  // garage fronts
  k.garageDoor(2.2, 0.02, ZG, 4.9, false); k.garageDoor(7.25, 0.02, ZW, 2.7, false);
  k.sconce(-0.45, 2.0, ZG); k.sconce(5.2, 2.0, ZG);
  for (const [x, w, z] of [[XG + 0.4, 0.8, ZG], [5.2, 1.0, ZG]]) k.box('stone', m.stone, w, 1.3, 0.1, x, 0.0, z + 0.05);
  k.box('stone', m.stone, 0.1, 1.3, ZG - ZP, XG - 0.05, 0.4, (ZP + ZG) / 2);
  { // house number plaque
    const pc = document.createElement('canvas'); pc.width = 32; pc.height = 128; const pg = pc.getContext('2d');
    pg.fillStyle = '#232629'; pg.fillRect(0, 0, 32, 128); pg.fillStyle = '#f1f0ea'; pg.font = '700 21px Arial, sans-serif'; pg.textAlign = 'center';
    '14960'.split('').forEach((d, i) => pg.fillText(d, 16, 26 + i * 23));
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6 }); k.own.push(pt, pm);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.02), [m.dark, m.dark, m.dark, m.dark, pm, m.dark]); pl.position.set(-0.84, 1.95, ZG + 0.012); k.reg(pl, 'finish');
  }
  for (const x of [-0.45, 5.25]) {
    const g = new THREE.Group(), pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 10), m.pot); pot.position.y = 0.21; g.add(pot);
    const leaf = new THREE.Mesh(blobGeo(0.3, 3), m.leafB); leaf.position.y = 0.55; g.add(leaf);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), m.bloomR); b.position.set(Math.cos(i * 1.05) * 0.2, 0.62 + (i % 2) * 0.12, Math.sin(i * 1.05) * 0.2); g.add(b); }
    g.position.set(x, demY(x, ZG + 0.35) + 0.02, ZG + 0.35); k.reg(g, 'green');
  }
  // second-floor fronts
  for (const [bx] of bays) k.win(bx, F2 + 1.44, ZF2 + 0.625, 0, 1.75, 1.45, { cols: 2, shutters: true });
  k.win(4.25, F2 + 1.72, ZF2, 0, 1.9, 0.62, { cols: 3, rows: 1, lit: false });
  // sides
  k.win(XL, FF + 1.5, 1.0, -Math.PI / 2, 1.2, 1.45); k.win(XL, F2 + 1.35, 1.5, -Math.PI / 2, 0.95, 1.3, { lit: false }); k.win(XL, F2 + 1.35, -3.6, -Math.PI / 2, 0.95, 1.3);
  k.win(XL, E2 + 1.05, zr, -Math.PI / 2, 0.6, 0.75, { cols: 1, rows: 1, sill: false, lit: false });
  k.win(XR, F2 + 1.6, 2.7, Math.PI / 2, 1.9, 0.8, { cols: 3, rows: 1 }); k.win(XR, F2 + 1.35, -3.8, Math.PI / 2, 0.95, 1.3, { lit: false });
  k.win(XW, 1.75, 2.1, Math.PI / 2, 0.9, 0.9, { lit: false }); k.win(XR, FF + 1.5, -4.2, Math.PI / 2, 1.2, 1.4);
  // back
  k.win(-4.4, FF + 1.5, ZB, Math.PI, 1.8, 1.5, { cols: 3 }); k.win(-1.05, FF + 1.06, ZB, Math.PI, 1.9, 2.1, { rows: 1, sill: false }); k.win(3.4, FF + 1.7, ZB, Math.PI, 1.6, 1.2, { cols: 3, lit: false });
  for (const [x, w, lit] of [[-4.6, 1.3, false], [-1.6, 1.0, true], [1.6, 1.0, false], [4.2, 1.3, true]]) k.win(x, F2 + 1.35, ZB, Math.PI, w, 1.3, { lit });
  // covered deck and stairs
  const dx0 = -2.9, dx1 = 0.8, dz = -10.4, dy = FF - 0.05;
  k.box('finish', m.deck, dx1 - dx0, 0.16, ZB - dz, (dx0 + dx1) / 2, dy - 0.16, (ZB + dz) / 2);
  for (const x of [dx0 + 0.09, dx1 - 0.09]) { const gy = demY(x, dz + 0.1); k.box('finish', m.trim, 0.17, 3.05 - gy + 0.2, 0.17, x, gy - 0.2, dz + 0.1); }
  k.shed(dx0 - 0.3, dx1 + 0.3, ZB, dz - 0.35, 3.72, 0.16);
  k.box('finish', m.trim, dx1 - dx0, 0.22, 0.16, (dx0 + dx1) / 2, 2.8, dz + 0.1);
  for (const y of [dy + 0.35, dy + 0.68, dy + 1.0]) { k.box('finish', m.dark, dx1 - dx0, 0.04, 0.04, (dx0 + dx1) / 2, y, dz + 0.04); k.box('finish', m.dark, 0.04, 0.04, ZB - dz, dx0 + 0.04, y, (ZB + dz) / 2); }
  k.box('finish', m.deck, 2.0, 0.16, 1.4, dx1 + 1.0, dy - 0.16, ZB - 0.7);
  for (let i = 0; i < 6; i++) { const sy = dy - 0.16 - (i + 1) * 0.19, sz = ZB - 1.4 - 0.15 - i * 0.29; if (sy < demY(dx1 + 1.0, sz) - 0.1) break; k.box('finish', m.deck, 1.2, 0.08, 0.29, dx1 + 1.4, sy, sz); }
  for (const x of [dx1 + 0.1, dx1 + 1.9]) { const gy = demY(x, ZB - 1.3); k.box('finish', m.trim, 0.12, dy - gy, 0.12, x, gy - 0.1, ZB - 1.3); }
  // planting, matched to the aerial
  k.spruce(-7.25, 6.45, 6.6, 5);
  for (const [x, z, s, mat] of [[-8.8, 4.2, 1.5], [-9.3, 6.6, 1.25, m.leafC], [-8.6, 8.2, 1.1], [-6.4, 8.3, 1.2, m.leafC], [-4.9, 7.3, 1.35], [-3.6, 6.7, 1.1, m.leafC], [-7.05, 1.2, 1.3], [-7.0, -1.6, 1.15, m.leafC], [9.7, 4.3, 1.5, m.leafC], [9.9, 5.9, 1.2], [-6.5, 11.3, 1.2], [-6.2, 13.2, 1.0, m.leafC]]) k.shrub(x, z, s, demY(x, z), mat);
  for (const [x, z, mat] of [[-5.6, 6.6, m.bloomY], [-6.1, 7.1, m.bloomY], [-4.2, 6.4, m.bloomR], [-7.9, 7.4, m.bloomY], [-9.0, 5.5, m.bloomR], [-3.0, 6.6, m.bloomY]]) { const b = new THREE.Mesh(blobGeo(0.26, x * 3), mat); b.position.set(x, demY(x, z) + 0.2, z); b.scale.y = 0.7; k.reg(b, 'green'); }
  for (const [x, z, s] of [[-3.2, 7.75, 0.34], [-3.95, 7.95, 0.28], [-2.75, 7.9, 0.24], [-4.7, 8.25, 0.3]]) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), m.rock); rk.position.set(x, demY(x, z) + s * 0.45, z); rk.scale.y = 0.7; rk.rotation.y = x; k.reg(rk, 'green'); }
  // community sign in the front bed
  const sign = new THREE.Group(), sc = document.createElement('canvas'); sc.width = 256; sc.height = 192; const sg2 = sc.getContext('2d');
  sg2.fillStyle = '#f4f2ea'; sg2.fillRect(0, 0, 256, 192); sg2.fillStyle = '#1b2831'; sg2.textAlign = 'center'; sg2.font = '700 46px Georgia, serif'; sg2.fillText('Oak Run', 128, 92); sg2.font = '500 22px Arial, sans-serif'; sg2.fillText('Model home', 128, 134); sg2.fillRect(40, 156, 176, 4);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 }); k.own.push(st, sm);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.94, 0.05), [m.trim, m.trim, m.trim, m.trim, sm, m.trim]); board.position.y = 1.25; sign.add(board);
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.9, 0.09), m.dark); post.position.set(s * 0.68, 0.95, 0); sign.add(post); }
  sign.position.set(-6.3, demY(-6.3, 12.1), 12.1); sign.rotation.y = 0.3; k.reg(sign, 'green', k.root);
  return { top: yr, E: E2, ZG, radius: 29.5, target: [1.0, 0.9, -2.6], shadow: 36, bottom: SITE.bottom, slabRise: 1.9, roofLow: 2.5, real: true };
}

export const PALETTE = { siding: '#E7E3D8', trim: '#F5F3EC', roof: '#3B3F45', door: '#1D5FB8' };
export const MODEL_PALETTE = { siding: '#9C9E96', trim: '#F1F0EA', roof: '#67635E', door: '#2A2B2D', garage: '#5F5F5C', stone: '#e6e1d9' };
const VIEWS = { front: [0, 0.2], corner: [-0.62, 0.34], right: [0.52, 0.3], hero: [0.27, 0.3], back: [Math.PI + 0.45, 0.36], above: [-0.5, 1.12] };

export function createHomeView(el, opts = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  const state = { type: opts.type || 'ranch', garage: opts.garage || 3, stone: opts.stone !== false };
  const palette = Object.assign({}, PALETTE, opts.palette || {});
  const desktopAO = opts.ao !== false && window.innerWidth >= 900 && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, desktopAO ? 1.5 : window.innerWidth < 720 ? 1.75 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement; canvas.setAttribute('aria-hidden', 'true'); el.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.environment = skyEnv(renderer);
  const camera = new THREE.PerspectiveCamera(24, 1, 10, 500);
  const hemi = new THREE.HemisphereLight(0xdfe9f5, 0x8a7f6a, 0.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
  const sm = window.innerWidth >= 900 && (opts.type === 'model') ? 3072 : 2048; sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 });
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbcd0f0, 0.45); scene.add(fill);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.15 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);
  const lampLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffc98a, 0, 11, 1.7); scene.add(l); return l; });

  let composer = null, gtao = null;
  if (desktopAO) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    gtao = new GTAOPass(scene, camera, 4, 4); gtao.blendIntensity = 0.95;
    gtao.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.3, thickness: 1.4, scale: 1.2, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(gtao); composer.addPass(new OutputPass());
  }
  const mats = makeMats(palette);
  const planes = opts.build ? {
    frame: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), shell: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
    roof: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), flat: new THREE.Plane(new THREE.Vector3(0, 0, -1), 0),
  } : null;
  if (planes) {
    const clip = (list, p) => list.forEach((mt) => { mt.clippingPlanes = [p]; mt.clipShadows = true; });
    clip([mats.lumber], planes.frame); clip([mats.siding, mats.batten, mats.shake], planes.shell);
    clip([mats.roof, mats.soffit], planes.roof); clip([mats.flat, mats.joint], planes.flat);
  }
  const cWrap = new THREE.Color('#eef0f1'), cSiding = new THREE.Color(palette.siding);
  const cDirt = new THREE.Color('#958a78'), cGrass = new THREE.Color(0x86a45c);

  let kit = null, info = null, dirty = true, shadowDirty = true;
  function rebuild() {
    if (kit) { scene.remove(kit.root); kit.root.traverse((c) => { if (c.geometry) c.geometry.dispose(); }); kit.own.forEach((x) => x.dispose()); }
    const walkout = state.type === 'reverse', real = state.type === 'model';
    kit = new Kit(mats, real ? null : profileFor(walkout)); kit.building = !!opts.build;
    info = real ? buildModelHome(kit, state) : state.type === 'two' ? buildTwoStory(kit, state) : buildRanch(kit, { ...state, walkout });
    if (opts.build) addFraming(kit);
    (kit.layers.stone || []).forEach((o) => (o.visible = state.stone));
    scene.add(kit.root);
    lampLights.forEach((l, i) => { const p = kit.lamps[i]; l.visible = !!p; if (p) l.position.set(p.x + kit.house.position.x, p.y, p.z); });
    if (info.target) target.set(...info.target); else target.set(0, walkout ? 0.5 : 1.3, 1.1);
    catcher.position.y = (info.bottom != null ? info.bottom : -kit.depth) - 0.01;
    catcher.visible = !real; // the surveyed block stands alone: a floor shadow only shows as stray slivers beside it
    const sb = info.shadow || 30; Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb }); sun.shadow.camera.updateProjectionMatrix();
    fit();
    if (opts.build) applyBuild(buildCur);
    dirty = shadowDirty = true;
  }

  // ----- camera -----
  const target = new THREE.Vector3(0, 1.3, 1.1);
  const v0 = opts.az != null ? [opts.az, opts.el || 0.3] : VIEWS[opts.view || 'corner'];
  let az = v0[0], elv = v0[1], azT = az, elT = elv, baseDist = 100, userTouched = false, drag = null, azUser = 0;
  function fit() {
    if (!kit) return;
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    const vh = (camera.fov * DEG) / 2, hh = Math.atan(Math.tan(vh) * camera.aspect);
    baseDist = ((info && info.radius) || 20.5) * (opts.fill || 1) / Math.sin(Math.min(vh, hh));
    const sx = typeof opts.shiftX === 'function' ? opts.shiftX(w, h) : opts.shiftX || 0, sy = typeof opts.shiftY === 'function' ? opts.shiftY(w, h) : opts.shiftY || 0;
    if (sx || sy) camera.setViewOffset(w, h, -sx * w, -sy * h, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); dirty = true;
  }
  el.style.touchAction = 'pan-y';
  if (opts.interactive !== false) {
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, az: opts.build ? azUser : azT, el: elT, touch: e.pointerType === 'touch' };
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      userTouched = true; el.style.cursor = 'grabbing'; el.dispatchEvent(new CustomEvent('homeview:touched'));
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const a = drag.az - (e.clientX - drag.x) * 0.0075;
      if (opts.build) azUser = a; else azT = a;
      if (!drag.touch) elT = clamp(drag.el + (e.clientY - drag.y) * 0.005, 0.08, 1.25);
    });
    const end = () => { drag = null; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
      if (!d) return; e.preventDefault(); userTouched = true;
      if (opts.build) azUser += d[0]; else azT += d[0];
      elT = clamp(elT + d[1], 0.08, 1.25);
    });
  }

  // ----- light -----
  const cDay = new THREE.Color('#fff5e4'), cWarm = new THREE.Color('#ff9b55'), cMoon = new THREE.Color('#93acd9');
  const cSkyD = new THREE.Color('#dfe9f5'), cSkyN = new THREE.Color('#2d3a52'), tmpC = new THREE.Color();
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(-0.45, 0.62, 0.64).normalize();
  let glow = 0;
  function applyLight(p) {
    const a = p.az * DEG, e = p.el * DEG, night = p.night || 0, warm = p.warm || 0;
    sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).lerp(moonDir, smooth(0.35, 1, night)).normalize();
    sun.position.copy(sunDir).multiplyScalar(80); sun.target.position.set(0, 0, 0);
    fill.position.set(-sunDir.x * 60, 30, -sunDir.z * 60);
    sun.color.copy(tmpC.copy(cDay).lerp(cWarm, warm)).lerp(cMoon, night);
    sun.intensity = lerp(lerp(3.3, 2.6, warm), 0.85, night);
    fill.intensity = lerp(0.45, 0.1, night);
    hemi.color.copy(cSkyD).lerp(cSkyN, night); hemi.intensity = lerp(lerp(0.45, 0.35, warm), 0.3, night);
    scene.environmentIntensity = lerp(0.85, 0.08, night);
    renderer.toneMappingExposure = lerp(1.05, 1.0, night);
    glow = night;
    mats.glassOn.emissiveIntensity = glow * 2.4; mats.glassOff.emissiveIntensity = glow * 0.12; mats.lamp.emissiveIntensity = glow * 5;
    lampLights.forEach((l) => (l.intensity = glow * 10));
    catcher.material.opacity = lerp(lerp(0.15, 0.03, warm), 0.1, night);
    dirty = shadowDirty = true;
  }
  const SK = Object.assign({ day: '#DCDDD8', gold: '#E6D2B8', dusk: '#55647A', night: '#131C25' }, opts.sky || {});
  const skyDay = new THREE.Color(SK.day), skyGold = new THREE.Color(SK.gold), skyDusk = new THREE.Color(SK.dusk), skyNight = new THREE.Color(SK.night);
  const skyAt = (warm, night) => '#' + tmpC.copy(skyDay).lerp(skyGold, warm * 0.85 * (1 - smooth(0, 0.4, night))).lerp(skyDusk, smooth(0, 0.5, night)).lerp(skyNight, smooth(0.4, 1, night)).getHexString();
  function timeParams(h) {
    const f = clamp((h - 6) / 13.5, 0, 1), el2 = Math.max(3, Math.sin(Math.PI * f) * 58);
    const night = smooth(19.1, 20.5, h), warm = 1 - smooth(5, 30, el2);
    return { az: lerp(-105, 105, f), el: el2, warm, night };
  }
  function setTime(h) {
    const p = timeParams(h); applyLight(p);
    if (opts.onSky) opts.onSky(skyAt(p.warm, p.night), p.night > 0.3);
  }

  // ----- build sequence -----
  let buildT = 0, buildCur = 0;
  const DAY = opts.day || { az: -38, el: 44, warm: 0.1, night: 0 }, DUSK = opts.dusk || { az: -70, el: 9, warm: 1, night: 0.86 };
  function applyBuild(t) {
    const L = kit.layers, each = (name, fn) => (L[name] || []).forEach(fn);
    each('stakes', (o) => (o.visible = t < 2.1));
    const sp = smooth(0.22, 0.85, t);
    each('slab', (o) => { o.visible = sp > 0.001; o.position.y = o.userData.y0 - (1 - sp) * (info.slabRise || 0.36); });
    planes.frame.constant = lerp(0.3, info.E + 0.1, smooth(1.0, 1.5, t));
    each('frame', (o) => (o.visible = t > 1.0 && t < 2.6));
    const tr = L.truss || [], tp = clamp((t - 1.45) / 0.5, 0, 1) * tr.length;
    tr.forEach((o, i) => { const kk = clamp(tp - i, 0, 1); o.visible = kk > 0 && t < 2.92; o.position.y = (1 - smooth(0, 1, kk)) * 1.6; });
    planes.shell.constant = lerp(0.3, info.top + 0.2, smooth(2.0, 2.5, t));
    each('shell', (o) => (o.visible = t > 2.0));
    planes.roof.constant = lerp(info.roofLow || info.E - 1.2, info.top + 0.6, smooth(2.45, 2.92, t));
    each('roof', (o) => (o.visible = t > 2.45));
    each('posts', (o) => (o.visible = t > 2.4));
    const pop = (name, a, b) => { const arr = L[name] || []; arr.forEach((o, i) => { const kk = smooth(a + ((b - a) * i) / arr.length, a + ((b - a) * i) / arr.length + 0.1, t); o.visible = kk > 0.001; o.scale.copy(o.userData.s0).multiplyScalar(lerp(0.4, 1, backOut(kk))); }); };
    pop('openings', 2.72, 3.0); pop('stone', 3.25, 3.45); pop('finish', 3.3, 3.5);
    const sc = smooth(3.0, 3.45, t); mats.siding.color.copy(cWrap).lerp(cSiding, sc); mats.batten.color.copy(mats.siding.color); mats.shake.color.copy(mats.siding.color);
    const sided = sc > 0.5;
    if (mats.siding.userData.sided !== sided) {
      mats.siding.userData.sided = sided; mats.siding.map = sided ? textures().lap : null; mats.batten.map = sided ? textures().batten : null; mats.shake.map = sided ? textures().shake : null;
      mats.siding.needsUpdate = mats.batten.needsUpdate = mats.shake.needsUpdate = true;
    }
    planes.flat.constant = lerp(info.ZG - 0.2, PL.zf, smooth(3.4, 3.75, t));
    if (kit.dirtPlanes) { const w = smooth(3.38, 3.86, t); kit.dirtPlanes[0].constant = -lerp(0, 22.8, w); kit.dirtPlanes[1].constant = lerp(0, -31, w); kit.layers.dirt[0].visible = w < 0.999; }
    each('flat', (o) => (o.visible = t > 3.4));
    const sod = smooth(3.55, 3.95, t); mats.grass.color.copy(cDirt).lerp(cGrass, sod); mats.grass.map = sod > 0.5 ? textures().grass : textures().concrete;
    const gr = L.green || []; gr.forEach((o, i) => { const kk = smooth(3.6 + (0.28 * i) / gr.length, 3.75 + (0.28 * i) / gr.length, t); o.visible = kk > 0.001; o.scale.copy(o.userData.s0).multiplyScalar(Math.max(0.001, backOut(kk))); });
    const n = smooth(4.1, 4.85, t);
    applyLight({ az: lerp(DAY.az, DUSK.az, n), el: lerp(DAY.el, DUSK.el, n), warm: lerp(DAY.warm, DUSK.warm, smooth(0, 0.6, n)), night: DUSK.night * smooth(0.25, 1, n) });
    if (opts.onSky) opts.onSky(skyAt(smooth(0, 0.5, n), DUSK.night * smooth(0.25, 1, n)), n > 0.55);
  }

  // ----- loop -----
  let running = false, raf = 0, last = 0, t0 = performance.now();
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (opts.build) {
      if (Math.abs(buildT - buildCur) > 0.0005) { buildCur += clamp((buildT - buildCur) * Math.min(1, dt * 8), -dt * 7, dt * 7); applyBuild(buildCur); }
      if (gtao) gtao.enabled = buildCur >= 3.985;
      azT = v0[0] + buildCur * (opts.spin == null ? 0.2 : opts.spin) + azUser;
    } else if (!userTouched && !reduce && !drag) {
      if (opts.sway) azT = v0[0] + opts.sway * Math.sin((now - t0) * 0.00028);
      else if (opts.autoRotate) azT += dt * 0.07;
    }
    const k = Math.min(1, dt * 7);
    if (Math.abs(azT - az) > 1e-4 || Math.abs(elT - elv) > 1e-4) { az += (azT - az) * k; elv += (elT - elv) * k; dirty = true; }
    if (!dirty) return;
    const d = baseDist * (opts.zoom || 1);
    camera.position.set(target.x + d * Math.sin(az) * Math.cos(elv), target.y + d * Math.sin(elv), target.z + d * Math.cos(az) * Math.cos(elv));
    camera.lookAt(target);
    if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    if (composer) composer.render(); else renderer.render(scene, camera);
    dirty = false;
  }
  const api = {
    start() { if (running) return; running = true; last = performance.now(); dirty = true; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    resize: fit,
    set(next) {
      const structural = (next.type && next.type !== state.type) || (next.garage && next.garage !== state.garage) || (next.stone != null && next.stone !== state.stone && (next.type || state.type) === 'model');
      Object.assign(state, next);
      if (structural) rebuild(); else { (kit.layers.stone || []).forEach((o) => (o.visible = state.stone)); dirty = shadowDirty = true; }
    },
    paint(next) {
      Object.assign(palette, next);
      mats.siding.color.set(palette.siding); mats.batten.color.set(palette.siding); mats.shake.color.set(palette.siding); cSiding.set(palette.siding);
      mats.trim.color.set(palette.trim); mats.soffit.color.set(palette.trim);
      mats.roof.color.set(palette.roof); mats.shutter.color.set(palette.roof).multiplyScalar(0.62); mats.door.color.set(palette.door);
      mats.garage.color.set(palette.garage || palette.trim); dirty = true;
    },
    time: setTime,
    light: applyLight,
    build(t) { buildT = clamp(t, 0, 5); },
    buildNow(t) { buildT = buildCur = clamp(t, 0, 5); applyBuild(buildCur); },
    view(name) {
      const v = VIEWS[name]; if (!v) return; userTouched = true;
      let a = v[0]; while (a - az > Math.PI) a -= 2 * Math.PI; while (a - az < -Math.PI) a += 2 * Math.PI;
      azT = a; elT = v[1];
    },
  };
  rebuild();
  if (opts.build) { applyBuild(0); } else if (opts.light) applyLight(opts.light); else setTime(opts.time == null ? 17.6 : opts.time);
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(el); else window.addEventListener('resize', fit);
  return api;
}
