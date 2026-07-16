const { mulberry32 } = require('./rng');

// Random-walk close-price series with occasional regime shifts (drift
// changes every ~30 days), long enough to compute technical indicators and
// label the next day's up/down move for the trend classifier.
function generatePriceSeries({ days = 300, seed = 3, startPrice = 100 } = {}) {
  const rng = mulberry32(seed);
  const closes = [startPrice];
  let regimeDrift = 0;

  for (let d = 1; d < days; d++) {
    if (d % 30 === 0) regimeDrift = (rng() - 0.5) * 0.004;
    const noise = (rng() - 0.5) * 0.02;
    const change = regimeDrift + noise;
    const next = Math.max(1, closes[closes.length - 1] * (1 + change));
    closes.push(next);
  }
  return closes;
}

function generatePriceSeed({ numSeries = 100, days = 300 } = {}) {
  const allSeries = [];
  for (let i = 0; i < numSeries; i++) {
    allSeries.push(
      generatePriceSeries({ days, seed: 1000 + i * 37, startPrice: 20 + (i % 20) * 15 }),
    );
  }
  return allSeries;
}

module.exports = { generatePriceSeries, generatePriceSeed };
