/**
 * Every calculator on the site. The home page search, the category index,
 * the sitemap and the page generator all read this list.
 * `pair` links an English page to its Spanish version (and back).
 */

export const SITE = {
  name: 'SmartestCalculator',
  short: 'SmartestCalculator',
  mark: 'SC',
  url: 'https://codxel.github.io/datawise-calculators/',
  repo: 'https://github.com/Codxel/datawise-calculators',
  author: 'Codxel',
  authorUrl: 'https://github.com/Codxel',
};

export const CATEGORIES = {
  ai: { en: 'AI and hardware', es: 'IA y hardware' },
  data: { en: 'Data and statistics', es: 'Datos y estadística' },
  money: { en: 'Money and debt', es: 'Dinero y deudas' },
  business: { en: 'Business and pricing', es: 'Negocio y precios' },
  work: { en: 'Work and pay', es: 'Trabajo y sueldo' },
  creators: { en: 'Creators and sellers', es: 'Creadores y vendedores' },
};

export const TOOLS = [
  {
    id: 'llm', path: 'llm/', lang: 'en', category: 'ai',
    title: 'Which local LLM can my PC run?',
    short: 'Local LLM planner',
    blurb: 'Ranks 38 open models for your GPU and RAM, with speed estimates and Ollama, llama.cpp and LM Studio settings.',
    keywords: 'vram gpu ollama llama local ai model memory tokens per second',
  },
  {
    id: 'ai-cost', path: 'ai-cost/', lang: 'en', category: 'ai',
    title: 'AI API cost calculator and token counter',
    short: 'AI API cost vs local',
    blurb: 'Monthly cost of Claude, GPT, Gemini and DeepSeek for your workload, and when a local GPU pays for itself.',
    keywords: 'llm token counter openai anthropic claude gpt gemini price pricing api cost tokens',
  },
  {
    id: 'bottleneck', path: 'bottleneck/', lang: 'en', category: 'ai',
    title: 'CPU and GPU bottleneck calculator',
    short: 'Bottleneck check',
    blurb: 'See which part limits your frame rate at 1080p, 1440p and 4K, and what upgrade would balance it.',
    keywords: 'cpu gpu bottleneck pc build gaming fps graphics card processor',
  },
  {
    id: 'psu', path: 'psu/', lang: 'en', category: 'ai',
    title: 'Power supply (PSU) wattage and electricity cost calculator',
    short: 'PSU and power cost',
    blurb: 'The PSU size your build needs and what it costs to run each month.',
    keywords: 'psu power supply wattage watts electricity cost pc power consumption kwh',
  },
  {
    id: 'ab-test', path: 'ab-test/', lang: 'en', category: 'data',
    title: 'A/B test significance and sample size calculator',
    short: 'A/B test calculator',
    blurb: 'Check whether a test result is real, and how many visitors you need before you start.',
    keywords: 'ab test split test statistical significance p value sample size conversion rate experiment',
  },
  {
    id: 'standard-deviation', path: 'standard-deviation/', lang: 'en', category: 'data',
    title: 'Standard deviation calculator',
    short: 'Standard deviation',
    blurb: 'Paste numbers to get the mean, median, sample and population standard deviation, variance and z-scores.',
    keywords: 'standard deviation variance mean median average z score statistics',
  },
  {
    id: 'debt-payoff', path: 'debt-payoff/', lang: 'en', category: 'money', pair: 'deudas',
    title: 'Debt payoff calculator: snowball vs avalanche',
    short: 'Debt payoff',
    blurb: 'Your debt-free date, the interest you will pay and the order to pay your debts in.',
    keywords: 'debt payoff snowball avalanche credit card loan interest payoff date',
  },
  {
    id: 'margin', path: 'margin/', lang: 'en', category: 'business', pair: 'margen',
    title: 'Profit margin and markup calculator',
    short: 'Margin and markup',
    blurb: 'Price from cost and margin, convert margin to markup and find your break-even point.',
    keywords: 'profit margin markup price cost break even gross margin pricing',
  },
  {
    id: 'furniture', path: 'furniture/', lang: 'en', category: 'business',
    title: 'Custom furniture job pricing',
    short: 'Furniture job pricing',
    blurb: 'Price a woodworking or cabinet job from materials, hours, overhead and the margin you want.',
    keywords: 'furniture woodworking cabinet quote job pricing carpenter',
  },
  {
    id: 'freelance-rate', path: 'freelance-rate/', lang: 'en', category: 'work', pair: 'tarifa-freelance',
    title: 'Freelance hourly rate and take-home pay calculator',
    short: 'Freelance rate',
    blurb: 'The hourly rate that covers taxes, costs, time off and Upwork or Fiverr fees, plus hourly to salary.',
    keywords: 'freelance hourly rate salary take home pay net income upwork fiverr consultant',
  },
  {
    id: 'fees', path: 'fees/', lang: 'en', category: 'creators',
    title: 'PayPal, eBay and Etsy fee calculator',
    short: 'Seller fees',
    blurb: 'What PayPal, eBay and Etsy keep from a sale, what you take home, and what to charge.',
    keywords: 'paypal fee ebay fee etsy fee seller marketplace commission',
  },
  {
    id: 'cpm', path: 'cpm/', lang: 'en', category: 'creators',
    title: 'CPM calculator',
    short: 'CPM calculator',
    blurb: 'Find cost, impressions or CPM from the other two, plus CTR and cost per click.',
    keywords: 'cpm cost per mille thousand impressions ads advertising cpc ctr',
  },
  {
    id: 'youtube-earnings', path: 'youtube-earnings/', lang: 'en', category: 'creators',
    title: 'YouTube earnings calculator',
    short: 'YouTube earnings',
    blurb: 'Estimate monthly AdSense income from views, niche RPM and Shorts.',
    keywords: 'youtube money earnings rpm adsense views shorts income creator',
  },
  {
    id: 'deudas', path: 'es/deudas/', lang: 'es', category: 'money', pair: 'debt-payoff',
    title: 'Calculadora para pagar deudas: bola de nieve o avalancha',
    short: 'Pagar deudas',
    blurb: 'Cuándo terminas de pagar, cuánto interés pagas y en qué orden conviene pagar.',
    keywords: 'deudas pagar tarjeta de credito prestamo interes bola de nieve avalancha',
  },
  {
    id: 'margen', path: 'es/margen/', lang: 'es', category: 'business', pair: 'margin',
    title: 'Calculadora de margen de ganancia y markup',
    short: 'Margen y markup',
    blurb: 'Precio desde el costo y el margen, margen a markup y punto de equilibrio.',
    keywords: 'margen de ganancia utilidad markup precio de venta costo punto de equilibrio',
  },
  {
    id: 'tarifa-freelance', path: 'es/tarifa-freelance/', lang: 'es', category: 'work', pair: 'freelance-rate',
    title: 'Calculadora de tarifa por hora freelance y sueldo neto',
    short: 'Tarifa freelance',
    blurb: 'La tarifa que cubre impuestos, gastos, vacaciones y comisiones de Upwork o Fiverr, y tu sueldo neto.',
    keywords: 'tarifa por hora freelance sueldo neto salario independiente upwork fiverr cuanto cobrar',
  },
];

export const toolById = (id) => TOOLS.find((t) => t.id === id);
