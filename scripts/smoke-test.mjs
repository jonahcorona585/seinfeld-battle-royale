import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const html = resolve('dist/index.html');
if (!existsSync(html)) throw new Error('Vite output missing: dist/index.html');
const content = readFileSync(html, 'utf8');
for (const token of ['renderCanvas', 'src=', 'NEW YORK']) {
  if (!content.includes(token)) throw new Error('Built entry missing expected marker: ' + token);
}
console.log('Browser game build smoke test passed.');
for (const asset of ['dist/manifest.webmanifest','dist/sw.js','dist/icon.svg']) {
  if (!existsSync(resolve(asset))) throw new Error('PWA asset missing: ' + asset);
}
