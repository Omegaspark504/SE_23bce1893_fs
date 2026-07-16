const DEFAULT_VOLATILITY = 0.02;

function computeHerfindahl(weights) {
  return weights.reduce((sum, w) => sum + w * w, 0);
}

// portfolio: [{ symbol, shares, currentPrice }]
// volatilityBySymbol: { [symbol]: dailyReturnStdDev }
function computePortfolioFeatures(portfolio, volatilityBySymbol = {}) {
  if (!portfolio.length) {
    return { vector: [0, 0, 0, 0, 0], numHoldings: 0, herfindahl: 0, weightedVolatility: 0, maxWeight: 0, totalValue: 0 };
  }

  const positionValues = portfolio.map((p) => p.shares * p.currentPrice);
  const totalValue = positionValues.reduce((a, b) => a + b, 0) || 1;
  const weights = positionValues.map((v) => v / totalValue);
  const herfindahl = computeHerfindahl(weights);

  const weightedVolatility = portfolio.reduce((acc, p, idx) => {
    const vol = volatilityBySymbol[p.symbol] ?? DEFAULT_VOLATILITY;
    return acc + weights[idx] * vol;
  }, 0);

  const maxWeight = Math.max(...weights);

  return {
    vector: [portfolio.length, herfindahl, weightedVolatility, maxWeight, totalValue],
    numHoldings: portfolio.length,
    herfindahl,
    weightedVolatility,
    maxWeight,
    totalValue,
  };
}

module.exports = { computeHerfindahl, computePortfolioFeatures, DEFAULT_VOLATILITY };
