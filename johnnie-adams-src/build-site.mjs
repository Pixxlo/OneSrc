// Builds the multi-page concept site into dist-site/.
import { build, transform } from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';

const OUT = 'dist-site';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/assets/fonts`, { recursive: true });

await build({
  entryPoints: { common: 'site/js/common.js', home: 'site/js/home.js', plans: 'site/js/plans.js', design: 'site/js/design.js', 'oak-run': 'site/js/oak-run.js', contact: 'site/js/contact.js' },
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020', legalComments: 'none',
  outdir: `${OUT}/assets/js`, chunkNames: 'chunks/[name]-[hash]',
});

const css = (await transform(fs.readFileSync('site/css/site.css', 'utf8'), { loader: 'css', minify: true })).code;
fs.writeFileSync(`${OUT}/assets/site.css`, css);
const leaflet = fs.readFileSync('node_modules/leaflet/dist/leaflet.css', 'utf8').replace(/url\(images\/[^)]+\)/g, 'none');
const map = (await transform(leaflet + '\n' + fs.readFileSync('site/css/map.css', 'utf8'), { loader: 'css', minify: true })).code;
fs.writeFileSync(`${OUT}/assets/map.css`, map);
fs.copyFileSync('node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2', `${OUT}/assets/fonts/albert-sans.woff2`);

const stamp = (path) => crypto.createHash('sha1').update(fs.readFileSync(path)).digest('hex').slice(0, 8);
const layout = fs.readFileSync('site/layout.html', 'utf8');
for (const file of fs.readdirSync('site/pages')) {
  const src = fs.readFileSync(`site/pages/${file}`, 'utf8');
  const m = src.match(/^<!--(\{[\s\S]*?\})-->\n?/);
  const meta = JSON.parse(m[1]), content = src.slice(m[0].length).trim();
  let html = layout
    .replace('{{title}}', meta.title).replace('{{title}}', meta.title)
    .replace('{{description}}', meta.description)
    .replace('{{head}}', (meta.css || []).map((c) => `<link rel="stylesheet" href="assets/${c}.css">`).join('\n'))
    .replace('{{content}}', () => content)
    .replace('{{scripts}}', (meta.scripts || ['common']).map((s) => `<script type="module" src="assets/js/${s}.js"></script>`).join('\n'));
  if (meta.nav) html = html.replace(`data-nav="${meta.nav}"`, `data-nav="${meta.nav}" aria-current="page"`);
  html = html.replace(/ data-nav="[^"]*"/g, '');
  // Stamp each stylesheet and script with a hash of its contents, so a returning visitor never pairs new pages with old files.
  html = html.replace(/(href|src)="(assets\/[^"?]+\.(?:css|js))"/g, (m, attr, path) => `${attr}="${path}?v=${stamp(`${OUT}/${path}`)}"`);
  fs.writeFileSync(`${OUT}/${file}`, html);
}
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? size(`${d}/${e.name}`) : fs.statSync(`${d}/${e.name}`).size), 0);
console.log('built', fs.readdirSync(OUT).filter((f) => f.endsWith('.html')).join(' '), '|', Math.round(size(OUT) / 1024), 'KB total');
for (const f of fs.readdirSync(`${OUT}/assets/js`)) if (f.endsWith('.js')) console.log('  js', f, Math.round(fs.statSync(`${OUT}/assets/js/${f}`).size / 1024), 'KB');
for (const f of fs.readdirSync(`${OUT}/assets/js/chunks`)) console.log('  chunk', f, Math.round(fs.statSync(`${OUT}/assets/js/chunks/${f}`).size / 1024), 'KB');
