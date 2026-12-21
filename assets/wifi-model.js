// A small library: its floor plan and a simple model of how Wi-Fi gets around it.
// No drawing in here, so the numbers on the page can be checked on their own.
// Distances are metres. x runs left to right, z runs top to bottom.

export const W = 32;
export const D = 20;

// What each material takes out of a 5 GHz signal, in dB.
export const LOSS = { brick: 10, block: 12, dry: 3, win: 3, glass: 3, door: 4, open: 0 };

// material, x0, z0, x1, z1, openings measured from the first end.
// A door's last number is which way it swings, for the drawing only.
export const WALLS = [
  ['brick', 0, 0, 32, 0, [[1.5, 5, 'win'], [6.6, 10.1, 'win'], [11.7, 15.2, 'win'], [21, 24.5, 'win'], [26.6, 30.1, 'win']]],
  ['brick', 32, 0, 32, 20, [[2, 6, 'win'], [9, 12, 'win'], [14.6, 18.4, 'win']]],
  ['brick', 0, 20, 32, 20, [[1.4, 4.2, 'win'], [5.2, 8, 'win'], [11.4, 14.6, 'glass'], [20.6, 24.4, 'win'], [26.8, 30.6, 'win']]],
  ['brick', 0, 0, 0, 20, [[1.6, 5.2, 'win'], [6.8, 10.4, 'win'], [13.4, 18.4, 'win']]],
  ['dry', 0, 12, 9, 12, [[3.2, 5.8, 'open']]],
  ['dry', 9, 12, 9, 20, [[2.6, 5.2, 'open']]],
  ['block', 17, 0, 17, 20, [[8.6, 9.6, 'door', -1], [14.6, 15.6, 'door', -1]]],
  ['block', 19.4, 0, 19.4, 20, [[5.4, 6.4, 'door'], [10, 11, 'door'], [15, 16, 'door']]],
  ['block', 19.4, 8, 32, 8, []],
  ['block', 19.4, 13, 32, 13, [[5.2, 6.1, 'door'], [9.4, 10.4, 'door']]],
  ['block', 24, 8, 24, 13, []],
  ['block', 27, 8, 27, 13, []],
  ['dry', 25.8, 13, 25.8, 20, [[4.4, 5.4, 'door']]],
];

// label: where the name sits; tall: the same on phones, where the plan is turned
export const ROOMS = [
  { name: 'Reading room', x0: 0, z0: 0, x1: 17, z1: 12, label: [8.4, 11.05], tall: [10.4, 3.7] },
  { name: 'Kids’ corner', x0: 0, z0: 12, x1: 9, z1: 20, label: [4.5, 13.1], tall: [8, 16.2] },
  { name: 'Front desk', x0: 9, z0: 12, x1: 17, z1: 20, label: [15, 17.8], tall: [16.2, 17.5] },
  { name: 'Hallway', x0: 17, z0: 0, x1: 19.4, z1: 20, quiet: true },
  { name: 'Meeting room', x0: 19.4, z0: 0, x1: 32, z1: 8, label: [25.8, 7.05], tall: [30.5, 4.05] },
  { name: 'Restrooms', x0: 19.4, z0: 8, x1: 24, z1: 13, service: true },
  { name: 'Network closet', x0: 24, z0: 8, x1: 27, z1: 13, service: true },
  { name: 'Break room', x0: 27, z0: 8, x1: 32, z1: 13, label: [29.6, 12.1], tall: [30.4, 10.55] },
  { name: 'Office', x0: 19.4, z0: 13, x1: 25.8, z1: 20, label: [22.6, 14.1], tall: [23.5, 16.2] },
  { name: 'Computers', x0: 25.8, z0: 13, x1: 32, z1: 20, label: [29.8, 14.05], tall: [30.9, 16.75] },
];

export const LAYOUTS = {
  bunched: [[11, 13.3], [15.2, 13], [18.2, 11.6], [18.2, 17.2]],
  planned: [[8.7, 7], [14.8, 14.2], [22.1, 6.1], [28.1, 15.2]],
};

// Walls as line segments, split wherever there is a door or a window.
export const SEGMENTS = [];
for (const [kind, x0, z0, x1, z1, gaps] of WALLS) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const at = (s) => [x0 + ((x1 - x0) * s) / len, z0 + ((z1 - z0) * s) / len];
  const add = (a, b, db) => { if (b > a && db) SEGMENTS.push([...at(a), ...at(b), db]); };
  let s = 0;
  for (const [a, b, type] of gaps) {
    add(s, a, LOSS[kind]);
    add(a, b, LOSS[type]);
    s = b;
  }
  add(s, len, LOSS[kind]);
}

// Received signal in dBm: 17 dBm sent, 47 dB lost in the first metre,
// then 30 dB for every tenfold increase in distance, then the walls.
export const TX = 17;
export const FIRST_METRE = 47;
export const SLOPE = 30;
export const GOOD = -67; // a common design target for voice and video calls

// The same walls as plain numbers (start, direction, dB), which slow phones
// get through much faster.
const FLAT = new Float64Array(SEGMENTS.flatMap(([x0, z0, x1, z1, db]) => [x0, z0, x1 - x0, z1 - z0, db]));

export function wallLoss(ax, az, bx, bz) {
  const rx = bx - ax;
  const rz = bz - az;
  let loss = 0;
  for (let i = 0; i < FLAT.length; i += 5) {
    const sx = FLAT[i + 2];
    const sz = FLAT[i + 3];
    const den = rx * sz - rz * sx;
    if (den < 1e-6 && den > -1e-6) continue;
    const qx = FLAT[i] - ax;
    const qz = FLAT[i + 1] - az;
    const t = (qx * sz - qz * sx) / den;
    if (t <= 0 || t >= 1) continue;
    const u = (qx * rz - qz * rx) / den;
    if (u >= 0 && u < 1) loss += FLAT[i + 4];
  }
  return loss;
}

export function signalAt(x, z, aps) {
  let best = -120;
  for (let i = 0; i < aps.length; i += 1) {
    const ax = aps[i][0];
    const az = aps[i][1];
    const d = Math.max(1, Math.hypot(x - ax, z - az));
    const open = TX - FIRST_METRE - SLOPE * Math.log10(d);
    if (open > best) best = Math.max(best, open - wallLoss(ax, az, x, z));
  }
  return best;
}

const SAMPLES = [];
for (const r of ROOMS) {
  for (let x = r.x0 + 0.5; x < r.x1; x += 1) {
    for (let z = r.z0 + 0.5; z < r.z1; z += 1) SAMPLES.push([x, z, r.name]);
  }
}

// Share of the whole floor that gets a strong signal, 0 to 1.
export function coverage(aps) {
  let good = 0;
  for (const [x, z] of SAMPLES) if (signalAt(x, z, aps) >= GOOD) good += 1;
  return good / SAMPLES.length;
}

export function coverageByRoom(aps) {
  const tally = {};
  for (const [x, z, name] of SAMPLES) {
    const t = (tally[name] ||= [0, 0]);
    t[1] += 1;
    if (signalAt(x, z, aps) >= GOOD) t[0] += 1;
  }
  return Object.fromEntries(Object.entries(tally).map(([k, [a, b]]) => [k, a / b]));
}
