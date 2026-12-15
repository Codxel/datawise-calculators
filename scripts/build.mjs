// Builds the static pages from pages/*.html fragments and src/site/registry.js.
// The output is committed, so the site still needs no build step to deploy.
//   node scripts/build.mjs          write every page, the sitemap and robots.txt
//   node scripts/build.mjs --check  fail if any committed file is out of date (CI)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { SITE, CATEGORIES, TOOLS, toolById } from '../src/site/registry.js';

const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const check = process.argv.includes('--check');
const TODAY = '2026-12-14';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const UI = {
  en: { all: 'All calculators', allShort: 'Calculators', other: 'Español', otherLang: 'es', source: 'Source on GitHub', madeBy: 'made by', license: 'MIT licensed', footerTitle: 'All calculators' },
  es: { all: 'Todas las calculadoras', allShort: 'Calculadoras', other: 'English', otherLang: 'en', source: 'Código en GitHub', madeBy: 'hecho por', license: 'licencia MIT', footerTitle: 'Todas las calculadoras' },
};

function readFragment(name) {
  const raw = readFileSync(join(root, 'pages', `${name}.html`), 'utf8');
  const m = /^<!--meta\s+([\s\S]*?)-->\s*/.exec(raw);
  if (!m) throw new Error(`pages/${name}.html: missing <!--meta {...}--> header`);
  return { meta: JSON.parse(m[1]), body: raw.slice(m[0].length) };
}

function catalog(lang, rel) {
  const label = (t) => (t.lang === lang ? '' : ` <span class="lang-tag" lang="${t.lang}">${t.lang.toUpperCase()}</span>`);
  return Object.entries(CATEGORIES)
    .map(([key, names]) => {
      const tools = TOOLS.filter((t) => t.category === key && (t.lang === lang || !t.pair))
        .sort((a, b) => (a.lang === lang ? 0 : 1) - (b.lang === lang ? 0 : 1));
      if (!tools.length) return '';
      const items = tools
        .map((t) => `        <li class="catalog-item" data-id="${t.id}" data-lang="${t.lang}" data-search="${esc(`${t.title} ${t.short} ${t.keywords} ${names.en} ${names.es}`.toLowerCase())}">
          <a href="${rel}${t.path}">${esc(t.title)}</a>${label(t)}
          <p>${esc(t.blurb)}</p>
        </li>`)
        .join('\n');
      return `    <section class="catalog-group" data-category="${key}">
      <h3>${esc(names[lang])}</h3>
      <ul>
${items}
      </ul>
    </section>`;
    })
    .filter(Boolean)
    .join('\n');
}

function footerLinks(lang, rel) {
  return Object.entries(CATEGORIES)
    .map(([key, names]) => {
      const links = TOOLS.filter((t) => t.category === key && t.lang === lang)
        .map((t) => `<li><a href="${rel}${t.path}">${esc(t.short)}</a></li>`)
        .join('');
      return links ? `<div><h4>${esc(names[lang])}</h4><ul>${links}</ul></div>` : '';
    })
    .join('\n        ');
}

function layout({ lang, path, meta, body, tool }) {
  const depth = path === '' ? 0 : path.split('/').filter(Boolean).length;
  const rel = depth === 0 ? './' : '../'.repeat(depth);
  const ui = UI[lang];
  const url = SITE.url + path;
  const pair = tool?.pair ? toolById(tool.pair) : null;
  const otherHref = pair ? rel + pair.path : lang === 'en' ? `${rel}es/` : rel;
  const homeHref = lang === 'en' ? rel : `${rel}es/`;
  const alternates = pair
    ? `\n  <link rel="alternate" hreflang="${lang}" href="${url}">\n  <link rel="alternate" hreflang="${pair.lang}" href="${SITE.url + pair.path}">`
    : path === '' || path === 'es/'
      ? `\n  <link rel="alternate" hreflang="en" href="${SITE.url}">\n  <link rel="alternate" hreflang="es" href="${SITE.url}es/">`
      : '';
  const image = meta.image ?? 'docs/screenshots/home.png';
  const jsonLd = tool
    ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.title, url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl } }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url, inLanguage: lang, author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl } };
  const scripts = (meta.scripts ?? []).map((s) => `  <script type="module" src="${rel}${s}"></script>`).join('\n');
  const main = body.replaceAll('{{root}}', rel).replaceAll('{{catalog}}', catalog(lang, rel));
  const current = (href) => (href === homeHref && (path === '' || path === 'es/') ? ' aria-current="page"' : '');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <link rel="canonical" href="${url}">${alternates}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(meta.ogTitle ?? meta.title)}">
  <meta property="og:description" content="${esc(meta.ogDescription ?? meta.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE.url}${image}">
  <meta name="theme-color" content="#14261f">
  <link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${rel}assets/fonts/archivo-latin-var.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${rel}assets/main.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="site-header">
    <div class="container">
      <a class="brand" href="${homeHref}"><span class="brand-mark" aria-hidden="true">${SITE.mark}</span><span>${SITE.name}</span></a>
      <nav class="site-nav" aria-label="${lang === 'es' ? 'Principal' : 'Main'}">
        <a href="${homeHref}"${current(homeHref)}><span class="hide-xs">${ui.all}</span><span class="show-xs">${ui.allShort}</span></a>
        <a href="${otherHref}" lang="${ui.otherLang}" hreflang="${ui.otherLang}">${ui.other}</a>
        <a class="hide-sm" href="${SITE.repo}">GitHub</a>
      </nav>
    </div>
  </header>

  <main class="container">
${main.trimEnd()}
  </main>

  <footer class="site-footer">
    <div class="container">
      <nav class="footer-links" aria-label="${ui.footerTitle}">
        ${footerLinks(lang, rel)}
      </nav>
      <div class="footer-meta">
        <span>${SITE.name}, ${ui.license}</span>
        <span><a href="${SITE.repo}">${ui.source}</a>, ${ui.madeBy} <a href="${SITE.authorUrl}">${SITE.author}</a></span>
      </div>
    </div>
  </footer>
${scripts}
</body>
</html>
`;
}

const outputs = [];
outputs.push({ file: 'index.html', html: layout({ lang: 'en', path: '', ...readFragment('home') }) });
outputs.push({ file: 'es/index.html', html: layout({ lang: 'es', path: 'es/', ...readFragment('es-home') }) });
for (const tool of TOOLS) {
  const frag = readFragment(tool.id);
  outputs.push({ file: `${tool.path}index.html`, html: layout({ lang: tool.lang, path: tool.path, tool, ...frag }) });
}

const urls = ['', 'es/', ...TOOLS.map((t) => t.path)];
outputs.push({
  file: 'sitemap.xml',
  html: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE.url}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`,
});

let stale = 0;
for (const { file, html } of outputs) {
  const target = join(root, file);
  const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
  if (current === html) continue;
  if (check) {
    console.error(`out of date: ${file}`);
    stale++;
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
    console.log('wrote', file);
  }
}
if (check && stale) {
  console.error('Run `node scripts/build.mjs` and commit the result.');
  process.exit(1);
}
if (check) console.log(`All ${outputs.length} generated files are up to date.`);
