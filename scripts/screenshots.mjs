// Renders the README screenshots with Playwright, serving the repo files
// through request interception (no local server needed).
// Usage: npm run screenshots
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';

// Resolved with require so a globally installed Playwright works too (NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright');

const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const origin = 'http://datawise.test';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };

const shots = [
  { path: '/', file: 'home.png' },
  {
    path: '/llm/',
    file: 'llm-planner.png',
    setup: async (page) => {
      await page.selectOption('#gpu', { label: 'NVIDIA RTX 5080' });
      await page.selectOption('#useCase', 'coding');
      await page.locator('.stats').evaluate((el) => window.scrollTo(0, el.offsetTop - 80));
    },
  },
  { path: '/furniture/', file: 'furniture-pricing.png' },
  {
    path: '/?q=15%25%20of%20240',
    file: 'home-math.png',
    setup: async (page) => { await page.locator('#q').evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.evaluate(() => window.scrollBy(0, -140)); },
  },
  { path: '/ai-cost/', file: 'ai-cost.png', setup: (page) => page.locator('.calc-layout').evaluate((el) => window.scrollTo(0, el.offsetTop - 24)) },
  { path: '/debt-payoff/', file: 'debt-payoff.png', setup: (page) => page.locator('#debt-verdict').evaluate((el) => window.scrollTo(0, el.closest('section').offsetTop - 24)) },
  { path: '/ab-test/', file: 'ab-test.png' },
  { path: '/es/margen/', file: 'margen-es.png' },
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await context.route(`${origin}/**`, async (route) => {
  let path = new URL(route.request().url()).pathname;
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(root, path));
    await route.fulfill({ body, contentType: types[extname(path)] ?? 'application/octet-stream' });
  } catch {
    await route.fulfill({ status: 404, body: 'not found' });
  }
});
await context.route(/^https?:\/\/(?!datawise\.test)/, (route) => route.abort());

const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

for (const shot of shots) {
  await page.goto(origin + shot.path);
  if (shot.setup) await shot.setup(page);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(root, 'docs/screenshots', shot.file) });
  console.log('saved', shot.file);
}

await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
