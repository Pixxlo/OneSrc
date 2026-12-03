import './common.js';
import L from 'leaflet';
import { $, $$, reduceMotion } from './util.js';

const el = $('#map');
const HOME = [38.857134, -94.8771891];
const KC = [38.97, -94.69];
const touch = window.matchMedia('(pointer: coarse)').matches;

const map = L.map(el, { scrollWheelZoom: false, dragging: !touch, zoomSnap: 0.5, attributionControl: true }).setView(HOME, 13);
map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);
let loaded = 0, failed = 0;
tiles.on('tileload', () => { loaded++; el.classList.remove('no-tiles'); });
tiles.on('tileerror', () => { if (++failed >= 3 && !loaded) el.classList.add('no-tiles'); });

L.marker(HOME, {
  icon: L.divIcon({ className: 'pin-home', html: '<span></span>', iconSize: [20, 20], iconAnchor: [10, 10] }),
  alt: 'Oak Run model home', keyboard: false,
}).addTo(map).bindTooltip('Oak Run model home', { permanent: true, direction: 'right', offset: [14, 0], className: 'pin-label' });

$$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
  const z = +b.dataset.zoom;
  map.setView(z <= 10 ? KC : HOME, z, { animate: !reduceMotion() });
  $$('[data-zoom]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));
