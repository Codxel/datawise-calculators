// Verifies that every relative href/src in the HTML pages points to a file in the repo.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { TOOLS } from '../src/site/registry.js';

const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
// Every generated page: the two hubs plus each calculator in the registry.
const pages = ['index.html', 'es/index.html', ...TOOLS.map((t) => `${t.path}index.html`)];
let broken = 0;

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(url)) continue;
    let target = join(root, dirname(page), url);
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    if (!existsSync(target)) {
      console.error(`${page}: broken link -> ${url}`);
      broken++;
    }
  }
}

if (broken) process.exit(1);
console.log(`Checked ${pages.length} pages: all internal links resolve.`);
