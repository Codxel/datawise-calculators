/** Descriptive statistics for a list of numbers: pure logic, no DOM. */

/** Pulls numbers out of free text: commas, spaces, tabs or new lines. */
export function parseNumbers(text) {
  return (String(text ?? '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) || []).map(Number).filter(Number.isFinite);
}

export function describe(values) {
  const xs = values.filter(Number.isFinite);
  const count = xs.length;
  if (count === 0) return null;
  const sum = xs.reduce((s, x) => s + x, 0);
  const mean = sum / count;
  const ss = xs.reduce((s, x) => s + (x - mean) ** 2, 0);
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  const median = count % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const popVariance = ss / count;
  const sampleVariance = count > 1 ? ss / (count - 1) : null;
  const sampleSd = sampleVariance === null ? null : Math.sqrt(sampleVariance);
  return {
    count, sum, mean, median,
    min: sorted[0], max: sorted[count - 1], range: sorted[count - 1] - sorted[0],
    popVariance, popSd: Math.sqrt(popVariance),
    sampleVariance, sampleSd,
    standardError: sampleSd === null ? null : sampleSd / Math.sqrt(count),
    cv: sampleSd !== null && mean !== 0 ? sampleSd / Math.abs(mean) : null,
  };
}

/** z-score of a value against a mean and standard deviation. */
export function zScore(x, mean, sd) {
  return sd > 0 ? (x - mean) / sd : null;
}
