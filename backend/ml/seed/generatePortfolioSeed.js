const { mulberry32 } = require('./rng');

// Synthetic per-symbol baseline volatility (daily return std-dev), roughly
// reflecting real-world sector risk profiles: mega-cap tech and consumer
// staples on the low end, growth/momentum names and crypto on the high end.
const SYMBOL_POOL = [
  { symbol: 'AAPL', volatility: 0.018 },
  { symbol: 'MSFT', volatility: 0.017 },
  { symbol: 'GOOGL', volatility: 0.02 },
  { symbol: 'TSLA', volatility: 0.045 },
  { symbol: 'NVDA', volatility: 0.04 },
  { symbol: 'AMZN', volatility: 0.022 },
  { symbol: 'JNJ', volatility: 0.011 },
  { symbol: 'PG', volatility: 0.01 },
  { symbol: 'KO', volatility: 0.009 },
  { symbol: 'XOM', volatility: 0.02 },
  { symbol: 'JPM', volatility: 0.019 },
  { symbol: 'BTC', volatility: 0.06 },
  { symbol: 'ETH', volatility: 0.07 },
];

// Calibrated against representative portfolios: a well-diversified 4-8
// holding portfolio of low-volatility names should land Low, a single
// moderate-vol holding (or a 50/50 safe+volatile mix) should land Medium,
// and a single high-volatility holding should land High. The earlier
// weighting (weightedVolatility*10 + herfindahl*2) over-weighted
// concentration: even a 4-holding equal-weight portfolio has HHI=0.25,
// which alone produced a "High" score regardless of how low-risk the
// underlying assets were.
function riskLevelFromScore(score) {
  if (score < 0.5) return 'Low';
  if (score < 0.9) return 'Medium';
  return 'High';
}

function computeRiskScore(weightedVolatility, herfindahl) {
  return weightedVolatility * 20 + herfindahl * 0.4;
}

// Generates synthetic portfolios with controlled concentration/volatility,
// with a risk label derived from a weighted volatility+concentration
// formula. The RF classifier then learns a smooth mapping from portfolio
// features to risk level instead of hardcoding the formula at inference.
function generatePortfolioSeed({ count = 2000, seed = 11 } = {}) {
  const rng = mulberry32(seed);
  const rows = [];

  for (let i = 0; i < count; i++) {
    const numHoldings = 1 + Math.floor(rng() * 8);
    const shuffled = [...SYMBOL_POOL]
      .map((s) => ({ s, sortKey: rng() }))
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(0, numHoldings)
      .map((x) => x.s);

    const rawWeights = shuffled.map(() => rng());
    const weightSum = rawWeights.reduce((a, b) => a + b, 0);
    const weights = rawWeights.map((w) => w / weightSum);
    const totalValue = 1000 + rng() * 99000;

    const portfolio = shuffled.map((s, idx) => {
      const value = weights[idx] * totalValue;
      const currentPrice = 10 + rng() * 490;
      const shares = value / currentPrice;
      const avgPrice = currentPrice * (0.8 + rng() * 0.4);
      return { symbol: s.symbol, shares, avgPrice, currentPrice };
    });

    const volatilityBySymbol = Object.fromEntries(shuffled.map((s) => [s.symbol, s.volatility]));
    const herfindahl = weights.reduce((sum, w) => sum + w * w, 0);
    const weightedVolatility = shuffled.reduce((sum, s, idx) => sum + weights[idx] * s.volatility, 0);

    const riskScore = computeRiskScore(weightedVolatility, herfindahl);
    const riskLevel = riskLevelFromScore(riskScore);

    rows.push({ portfolio, volatilityBySymbol, riskLevel, riskScore });
  }
  return rows;
}

module.exports = { SYMBOL_POOL, generatePortfolioSeed, riskLevelFromScore };
