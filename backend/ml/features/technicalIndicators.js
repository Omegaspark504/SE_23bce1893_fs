function sma(closes, period) {
  if (closes.length < period) return 0;
  const slice = closes.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function rsi(closes, period = 14) {
  if (closes.length < period + 1) return 50;
  const slice = closes.slice(-(period + 1));
  let gains = 0;
  let losses = 0;
  for (let i = 1; i < slice.length; i++) {
    const diff = slice[i] - slice[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function momentum(closes, period) {
  if (closes.length <= period) return 0;
  const past = closes[closes.length - 1 - period];
  const current = closes[closes.length - 1];
  return past === 0 ? 0 : (current - past) / past;
}

function volatility(closes, period) {
  if (closes.length < period) return 0;
  const slice = closes.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / period;
  if (mean === 0) return 0;
  const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
  return Math.sqrt(variance) / mean;
}

// closes: ascending array of daily close prices, most recent last.
// Requires at least 21 data points for a meaningful vector (shorter series
// degrade gracefully via the per-indicator fallbacks above).
function computeFeatureVector(closes) {
  return [
    sma(closes, 5),
    sma(closes, 10),
    sma(closes, 20),
    rsi(closes, 14),
    momentum(closes, 5),
    momentum(closes, 10),
    volatility(closes, 10),
    volatility(closes, 20),
  ];
}

module.exports = { sma, rsi, momentum, volatility, computeFeatureVector };
