import { build } from 'esbuild';
import fs from 'node:fs';
const out = await build({ entryPoints: ['src/site.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = out.outputFiles[0].text;
const font = (pkg, file) => fs.readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${file}`).toString('base64');
const fonts = `@font-face{font-family:"Aleo";font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font('aleo', 'aleo-latin-wght-normal.woff2')}) format("woff2")}
@font-face{font-family:"Libre Franklin";font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font('libre-franklin', 'libre-franklin-latin-wght-normal.woff2')}) format("woff2")}`;
let html = fs.readFileSync('src/index.html', 'utf8');
const leaflet = fs.readFileSync('node_modules/leaflet/dist/leaflet.css', 'utf8').replace(/url\(images\/[^)]+\)/g, 'none').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '');
html = html.replace('/*LEAFLET*/', () => leaflet);
html = html.replace('/*FONTS*/', () => fonts).replace('/*SCRIPT*/', () => js.replace(/<\/script/g, '<\\/script'));
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB', 'js', (js.length / 1024).toFixed(0) + ' KB');
