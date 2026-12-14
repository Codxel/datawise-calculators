<div align="center">

# DataWise Calculators

**Open-source browser calculators built on real data and transparent models.**

[![CI](https://github.com/Codxel/datawise-calculators/actions/workflows/ci.yml/badge.svg)](https://github.com/Codxel/datawise-calculators/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f6b52.svg)](LICENSE)
![Dependencies](https://img.shields.io/badge/dependencies-0-0ea5a4.svg)
![Vanilla JS](https://img.shields.io/badge/vanilla-ES%20modules-f7df1e.svg)

[**Live demo**](https://codxel.github.io/datawise-calculators/) ·
[Local LLM planner](https://codxel.github.io/datawise-calculators/llm/) ·
[Furniture job pricing](https://codxel.github.io/datawise-calculators/furniture/)

</div>

![DataWise Calculators home page](docs/screenshots/home.png)

## Overview

DataWise Calculators is a set of static, privacy-friendly web tools that turn specs and cost inputs into clear decisions. All of the computation runs client-side, there is no backend, and every formula is documented and unit tested.

| Tool | What it answers | Highlights |
| --- | --- | --- |
| **Local LLM hardware planner** | *Which open model should I run on this machine, and with what settings?* | 38 models, 66 hardware profiles, memory and speed estimates, MoE-aware offloading, Ollama / llama.cpp / LM Studio configs |
| **Furniture job pricing** | *What should I charge for this custom job?* | Margin-based pricing, waste allowance, overhead per hour, deposit check, margin-to-markup conversion |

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

## Tech stack

- **HTML + CSS + vanilla JavaScript (ES modules).** No framework, no build step, no runtime dependencies.
- **`node:test`** for unit tests of the pure calculation modules.
- **Playwright** (optional) to render the README screenshots.
- **GitHub Actions** for CI and **GitHub Pages** for hosting.
- Accessible markup (labels, `aria-live` results, keyboard-selectable table rows) and automatic dark mode.

## Project structure

```text
.
├── index.html               # Landing page
├── llm/index.html           # Local LLM planner page
├── furniture/index.html     # Furniture pricing page
├── assets/
│   ├── main.css             # Design tokens, layout and components (light/dark)
│   ├── fonts/               # Self-hosted Archivo variable font (SIL OFL 1.1)
│   └── favicon.svg
├── src/
│   ├── llm/
│   │   ├── catalog.js       # GPUs, RAM kits, quantizations and models (data)
│   │   ├── planner.js       # Pure estimation and ranking logic
│   │   └── ui.js            # DOM bindings
│   ├── furniture/
│   │   ├── pricing.js       # Pure pricing logic
│   │   └── ui.js            # DOM bindings
│   ├── home/readout.js      # Live planner readout on the landing page
│   └── shared/dom.js        # Escaping, currency formatting, clipboard
├── tests/                   # node:test unit tests
├── scripts/
│   ├── check-links.mjs      # Fails CI on broken internal links
│   └── screenshots.mjs      # Regenerates docs/screenshots
└── .github/workflows/ci.yml
```

Logic and presentation are separated on purpose: `planner.js` and `pricing.js` never touch the DOM, so they can be tested in Node and reused elsewhere.

## Getting started

Requirements: a modern browser. Node.js 20+ is only needed for tests.

```bash
git clone https://github.com/Codxel/datawise-calculators.git
cd datawise-calculators

# Serve the static files (ES modules need http://, not file://)
npm start              # same as: python3 -m http.server 8000
# open http://localhost:8000

# Run the unit tests and link check
npm test
node scripts/check-links.mjs

# Regenerate README screenshots (requires Playwright)
npm run screenshots
```

## Updating the model catalog

Add or edit entries in [`src/llm/catalog.js`](src/llm/catalog.js). Each model needs total and active parameters (billions), layer count, f16 KV cache size per token (KB), maximum context and a 0 to 100 score per use case. Run `npm test`: the catalog test validates field ranges and tag formats.

## Deployment

The site is plain static files. In **Settings → Pages**, choose *Deploy from a branch* with `main` and `/ (root)`. The site will be served at `https://codxel.github.io/datawise-calculators/`.

## Roadmap

- Shareable URLs that encode the planner inputs
- Prompt-processing (prefill) speed estimates alongside decoding speed
- Export the furniture quote as a printable PDF

## License

[MIT](LICENSE) © Codxel
