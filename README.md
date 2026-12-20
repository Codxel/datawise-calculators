<div align="center">

# SmartestCalculator

**A universal calculator: 16 open-source browser tools with the math shown, plus a search box that also does arithmetic.**

[![CI](https://github.com/Codxel/datawise-calculators/actions/workflows/ci.yml/badge.svg)](https://github.com/Codxel/datawise-calculators/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f6b52.svg)](LICENSE)
![Dependencies](https://img.shields.io/badge/dependencies-0-0ea5a4.svg)
![Vanilla JS](https://img.shields.io/badge/vanilla-ES%20modules-f7df1e.svg)

[**Live demo**](https://codxel.github.io/datawise-calculators/) ·
[AI API cost](https://codxel.github.io/datawise-calculators/ai-cost/) ·
[Local LLM planner](https://codxel.github.io/datawise-calculators/llm/) ·
[Debt payoff](https://codxel.github.io/datawise-calculators/debt-payoff/) ·
[En español](https://codxel.github.io/datawise-calculators/es/)

</div>

![SmartestCalculator home page](docs/screenshots/home.png)

## Overview

SmartestCalculator is a set of static, privacy-friendly web tools that turn specs and cost inputs into clear decisions. All of the computation runs client-side, there is no backend, and every formula is documented and unit tested.

The home page works as one **universal calculator**: type to filter every tool by name or keyword (accent-insensitive, in English or Spanish), or type an expression such as `15% of 240`, `1500 + 13%` or `sqrt(2) * 3` and get the answer in place. Expressions go through a small recursive-descent parser in [`src/site/expr.js`](src/site/expr.js); nothing is passed to `eval`.

![Typing a sum in the search box](docs/screenshots/home-math.png)

| Category | Tool | What it answers |
| --- | --- | --- |
| AI and hardware | [Local LLM planner](https://codxel.github.io/datawise-calculators/llm/) | Which open model runs on this machine, how fast, and with what runner settings |
| | [AI API cost and token counter](https://codxel.github.io/datawise-calculators/ai-cost/) | Monthly cost of 13 Claude, GPT, Gemini and DeepSeek models for a workload, and when a local GPU pays back |
| | [CPU/GPU bottleneck](https://codxel.github.io/datawise-calculators/bottleneck/) | Which part limits games at 1080p, 1440p and 4K, and the smallest upgrade that balances it |
| | [Power supply (PSU)](https://codxel.github.io/datawise-calculators/psu/) | PSU wattage with headroom, plus monthly electricity cost |
| Data and statistics | [A/B test](https://codxel.github.io/datawise-calculators/ab-test/) | Significance (z-test, p-value, confidence interval) and sample size before a test |
| | [Standard deviation](https://codxel.github.io/datawise-calculators/standard-deviation/) | Sample and population SD, variance, median, standard error, z-scores |
| Money and debt | [Debt payoff](https://codxel.github.io/datawise-calculators/debt-payoff/) · [es](https://codxel.github.io/datawise-calculators/es/deudas/) | Debt-free date and interest with snowball, avalanche and minimum payments |
| | [APY interest by period](https://codxel.github.io/datawise-calculators/apy/) · [es](https://codxel.github.io/datawise-calculators/es/rendimiento-apy/) | Interest per second, day, week, month or any length of time at an APY or APR, reinvested or withdrawn |
| Business and pricing | [Margin and markup](https://codxel.github.io/datawise-calculators/margin/) · [es](https://codxel.github.io/datawise-calculators/es/margen/) | Price from cost and margin or markup, conversion table, break-even units |
| | [Furniture job pricing](https://codxel.github.io/datawise-calculators/furniture/) | What to charge for a custom woodworking job |
| | [Small business profit](https://codxel.github.io/datawise-calculators/business-profit/) · [es](https://codxel.github.io/datawise-calculators/es/ganancias-negocio/) | Monthly profit, margin, break-even and payback for 11 common businesses |
| | [Coffee shop](https://codxel.github.io/datawise-calculators/coffee-shop-profit/), [food truck](https://codxel.github.io/datawise-calculators/food-truck-profit/), [laundromat](https://codxel.github.io/datawise-calculators/laundromat-profit/), [vending](https://codxel.github.io/datawise-calculators/vending-machine-profit/) | The same model with numbers and notes for each business |
| Work and pay | [Freelance rate](https://codxel.github.io/datawise-calculators/freelance-rate/) · [es](https://codxel.github.io/datawise-calculators/es/tarifa-freelance/) | Hourly rate that covers taxes, costs, time off and platform fees; hourly to take-home pay |
| Creators and sellers | [PayPal, eBay and Etsy fees](https://codxel.github.io/datawise-calculators/fees/) | Fees, profit and what to charge, with current US rates |
| | [CPM](https://codxel.github.io/datawise-calculators/cpm/) | Spend, impressions or CPM from the other two, plus CPC and CTR |
| | [YouTube earnings](https://codxel.github.io/datawise-calculators/youtube-earnings/) | Monthly and yearly ad revenue range by niche RPM, long-form and Shorts |
| | [TikTok earnings](https://codxel.github.io/datawise-calculators/tiktok-earnings/) | Creator Rewards on qualified views, LIVE diamonds and brand deals |
| | [Twitch earnings](https://codxel.github.io/datawise-calculators/twitch-earnings/) | Subs by tier and split, Prime, Bits and ads |
| | [Kick earnings](https://codxel.github.io/datawise-calculators/kick-earnings/) | 95/5 subs, tips, Partner hourly pay, compared with Twitch |

Prices and fee schedules that change over time carry a "checked on" date in their source file (`PRICES_CHECKED`, `FEES_CHECKED`).

## Local LLM hardware planner

![Ranked model results for an RTX 5080](docs/screenshots/llm-planner.png)

The planner ranks every model in the catalog for the user's machine and use case:

1. **Usable memory.** Discrete VRAM minus a runtime reserve, or 65 to 75% of unified memory on Apple Silicon. Optionally adds system RAM for offloading.
2. **Quantization choice.** Picks the highest-precision quant (Q8_0 to Q3_K_M) that fits fully on the GPU, otherwise falls back to a GPU + CPU split.
3. **Memory estimate.** `params × bits per weight / 8 + KV cache(context, precision) + overhead`.
4. **Speed estimate.** Decoding is memory-bandwidth bound, so `tokens/s ≈ effective bandwidth / active bytes per token`. The bytes are split between GPU and RAM bandwidth when the model is offloaded. Mixture-of-experts models only read their active parameters.
5. **Ranking.** A per-use-case quality score, with penalties for low-precision quants and CPU offload, then filtered by the minimum speed.
6. **Runner settings.** Generates copy-paste configuration (`num_ctx`, `num_gpu`, `-ngl`, `--n-cpu-moe`, KV cache type, threads) for the selected model.

The model is a deliberate simplification for planning. Speeds are single-user decoding estimates with about ±25% error. Catalog sources and assumptions are documented in [`src/llm/catalog.js`](src/llm/catalog.js).

## Furniture job pricing

![Furniture pricing calculator with cost breakdown](docs/screenshots/furniture-pricing.png)

Prices are set from a target **margin** rather than a markup (`price = cost / (1 - margin)`, rounded up to $5). The tool reports profit, profit per labor hour, the equivalent markup, tax, deposit and balance, and warns when the deposit does not cover materials.

## AI API cost vs local

![AI API cost table](docs/screenshots/ai-cost.png)

`monthly cost = requests × (input tokens × input price + output tokens × output price) ÷ 1M` for every model, ranked. The local side adds electricity while the GPU is busy and the hardware spread over its useful life; payback is `hardware ÷ (API bill − electricity)`. The token counter uses the usual English heuristics (about 4 characters or ¾ of a word per token) and shows a range.

## Debt payoff

![Debt payoff comparison](docs/screenshots/debt-payoff.png)

A month-by-month simulation: interest at `APR ÷ 12`, minimums on every debt, then the extra payment on the target debt (highest APR for avalanche, smallest balance for snowball). Paid-off minimums roll over to the next target.

## Tech stack

- **HTML + CSS + vanilla JavaScript (ES modules).** No framework and no runtime dependencies.
- **A tiny page generator** ([`scripts/build.mjs`](scripts/build.mjs), plain Node) writes the shared header, footer, SEO tags, `hreflang` pairs, JSON-LD and `sitemap.xml` around each page fragment. The generated HTML is committed, so GitHub Pages serves it as is, and CI fails if it is stale.
- **`node:test`** for unit tests of the pure calculation modules.
- **Playwright** (optional) to render the README screenshots.
- **GitHub Actions** for CI and **GitHub Pages** for hosting.
- Accessible markup (labels, `aria-live` results, keyboard-selectable table rows) and automatic dark mode.

## Project structure

```text
.
├── pages/                   # Page fragments (<main> content + meta header), one per tool
├── index.html, es/, llm/, ai-cost/, ...   # Generated pages (do not edit by hand)
├── sitemap.xml              # Generated
├── assets/                  # main.css (tokens, components, dark mode), fonts, favicon
├── src/
│   ├── site/
│   │   ├── registry.js      # Site name, categories and every tool (single source of truth)
│   │   ├── expr.js          # Safe expression parser for the search box
│   │   └── search.js        # Catalog filter, category chips, inline answers
│   ├── llm/                 # catalog.js (data), planner.js (logic), ui.js
│   ├── ai-cost/             # costs.js, ui.js
│   ├── pc/                  # hardware.js (data), bottleneck.js, psu.js, UIs
│   ├── stats/               # normal.js, abtest.js, describe.js, UIs
│   ├── debt/                # payoff.js, payoff-ui.js (English and Spanish)
│   ├── business/            # margin.js, profit.js (presets) and their UIs (English and Spanish)
│   ├── savings/             # apy.js, apy-ui.js (English and Spanish)
│   ├── work/                # rate.js, rate-ui.js (English and Spanish)
│   ├── fees/                # fees.js, fees-ui.js
│   ├── creator/             # cpm.js, streams.js (TikTok, Twitch, Kick) and their UIs
│   ├── furniture/           # pricing.js, ui.js
│   ├── home/readout.js      # Live LLM readout on the home page
│   └── shared/dom.js        # Escaping, number/money formatting, form binding
├── tests/                   # node:test unit tests (logic, parser, registry)
├── scripts/
│   ├── build.mjs            # Generates pages and sitemap; --check for CI
│   ├── check-links.mjs      # Fails CI on broken internal links
│   └── screenshots.mjs      # Regenerates docs/screenshots
└── .github/workflows/ci.yml
```

Logic and presentation are separated on purpose: every calculation module is pure (no DOM), so it is tested in Node and reused by both language versions.

### Adding a calculator

1. Write the pure logic in `src/<area>/` with tests in `tests/`.
2. Add `pages/<id>.html` with a `<!--meta {...}-->` header (title, description, scripts) and the page's `<main>` content.
3. Register the tool in `src/site/registry.js` (path, category, title, keywords, optional language `pair`).
4. Run `npm run build` and `npm run check`.

## Getting started

Requirements: a modern browser. Node.js 20+ is only needed for tests.

```bash
git clone https://github.com/Codxel/datawise-calculators.git
cd datawise-calculators

# Serve the static files (ES modules need http://, not file://)
npm start              # same as: python3 -m http.server 8000
# open http://localhost:8000

# Regenerate pages after editing pages/ or the registry
npm run build

# Generated files up to date, links, unit tests
npm run check

# Regenerate README screenshots (requires Playwright)
npm run screenshots
```

## Updating the model catalog

Add or edit entries in [`src/llm/catalog.js`](src/llm/catalog.js). Each model needs total and active parameters (billions), layer count, f16 KV cache size per token (KB), maximum context and a 0 to 100 score per use case. Run `npm test`: the catalog test validates field ranges and tag formats.

## Deployment

The site is plain static files. In **Settings → Pages**, choose *Deploy from a branch* with `main` and `/ (root)`. The site will be served at `https://codxel.github.io/datawise-calculators/`.

## Roadmap

- Shareable URLs that encode each calculator's inputs
- More Spanish versions (AI cost, A/B test)
- Prompt-processing (prefill) speed estimates alongside decoding speed
- Export the furniture quote as a printable PDF

## License

[MIT](LICENSE) © Codxel
