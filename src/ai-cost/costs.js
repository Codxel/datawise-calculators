/**
 * AI API cost vs running a model locally: pure logic, no DOM.
 *
 * API prices are USD per 1M tokens, standard tier, short prompts, checked on
 * 2026-12-14 against each provider's pricing page (OpenAI via a daily tracker).
 * Prices change often, so the page lets users edit every number.
 */

export const PRICES_CHECKED = '2026-12-14';

export const API_MODELS = [
  { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'Anthropic', input: 8, output: 40 },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'Anthropic', input: 4, output: 20 },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'Anthropic', input: 2, output: 10 },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'Anthropic', input: 0.1, output: 0.5 },
  { id: 'gpt-6-3-astra', name: 'GPT-6.3 Astra', provider: 'OpenAI', input: 8, output: 40 },
  { id: 'gpt-6-2-sol', name: 'GPT-6.2 Sol', provider: 'OpenAI', input: 2, output: 10 },
  { id: 'gpt-6-1-terra', name: 'GPT-6.1 Terra', provider: 'OpenAI', input: 1, output: 5 },
  { id: 'gpt-6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', input: 0.1, output: 0.5 },
  { id: 'gemini-3-1-pro', name: 'Gemini 3.1 Pro', provider: 'Google', input: 2, output: 12 },
  { id: 'gemini-3-5-flash', name: 'Gemini 3.5 Flash', provider: 'Google', input: 1.5, output: 9 },
  { id: 'gemini-3-1-flash-lite', name: 'Gemini 3.1 Flash-Lite', provider: 'Google', input: 0.25, output: 1.5 },
  { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro (peak hours)', provider: 'DeepSeek', input: 1.32, output: 3.96 },
  { id: 'deepseek-flash', name: 'DeepSeek V4.1 Flash (peak hours)', provider: 'DeepSeek', input: 0.3, output: 1.2 },
];

const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);

/**
 * Rough token estimate for text, without a tokenizer. English prose averages
 * about 4 characters or 0.75 words per token; code and non-English text use
 * more tokens, so the upper bound is 30% higher.
 */
export function estimateTokens(text) {
  const s = String(text ?? '');
  const chars = s.length;
  const words = (s.match(/\S+/g) || []).length;
  if (chars === 0) return { chars: 0, words: 0, tokens: 0, low: 0, high: 0 };
  const tokens = Math.max(1, Math.round(Math.max(chars / 4, words / 0.75)));
  return { chars, words, tokens, low: Math.round(tokens * 0.85), high: Math.round(tokens * 1.3) };
}

/** Monthly token volume for a workload. */
export function monthlyTokens({ requestsPerDay, inputTokens, outputTokens, daysPerMonth = 30 }) {
  const requests = n(requestsPerDay) * n(daysPerMonth);
  return { requests, input: requests * n(inputTokens), output: requests * n(outputTokens) };
}

/** Cost in USD of a token volume at per-1M prices. */
export function apiCost(volume, model) {
  return (volume.input * n(model.input) + volume.output * n(model.output)) / 1e6;
}

/** Every model's monthly cost, cheapest first. */
export function rankApiCosts(workload, models = API_MODELS) {
  const volume = monthlyTokens(workload);
  return models
    .map((m) => ({ model: m, monthly: apiCost(volume, m), perRequest: volume.requests ? apiCost(volume, m) / volume.requests : 0 }))
    .sort((a, b) => a.monthly - b.monthly);
}

/**
 * Local running cost: electricity while generating plus hardware spread over
 * its useful life. Compared with one API model to find the break-even point.
 */
export function localCost({ hardwareCost, lifeMonths, watts, hoursPerDay, pricePerKWh, daysPerMonth = 30 }) {
  const energyKWh = (n(watts) * n(hoursPerDay) * n(daysPerMonth)) / 1000;
  const electricity = energyKWh * n(pricePerKWh);
  const amortization = n(lifeMonths) > 0 ? n(hardwareCost) / n(lifeMonths) : 0;
  return { energyKWh, electricity, amortization, monthly: electricity + amortization };
}

/**
 * Months until buying the hardware pays for itself versus paying the API.
 * null when the API is as cheap as the electricity alone (never pays back).
 */
export function breakEvenMonths(apiMonthly, local, hardwareCost) {
  const saving = apiMonthly - local.electricity;
  if (saving <= 0) return null;
  return n(hardwareCost) / saving;
}
