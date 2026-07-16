const { RandomForestClassifier } = require('ml-random-forest');
const { GradientBoostingRegressor, GradientBoostingClassifier } = require('../ml/gbm');
const { loadArtifact } = require('../ml/serialization');
const { predictWithConfidence } = require('../ml/rfConfidence');
const { vectorize } = require('../ml/features/textVectorizer');
const { buildDailySeries, computeForecastFeatures } = require('../ml/features/expenseTimeSeries');
const { computePortfolioFeatures } = require('../ml/features/portfolioFeatures');
const { computeFeatureVector } = require('../ml/features/technicalIndicators');
const { CATEGORIES } = require('../ml/categories');
const Expense = require('../models/Expense');
const User = require('../models/Users');
const marketDataService = require('../services/marketDataService');

const modelCache = {};

// Trained artifacts are loaded once and cached in-process; run
// `npm run train:all` (see backend/ml/train/) to (re)generate them.
function getModel(name, loader) {
  if (!modelCache[name]) {
    const artifact = loadArtifact(name);
    if (!artifact) {
      throw new Error(`ML artifact "${name}" not found. Run "npm run train:${name}" (or train:all) first.`);
    }
    modelCache[name] = loader(artifact);
  }
  return modelCache[name];
}

const getCategorizerModel = () =>
  getModel('categorizer', (artifact) => ({
    rf: RandomForestClassifier.load(artifact.model),
    vocabulary: artifact.vocabulary,
    categories: artifact.categories,
  }));

const getForecastModel = () =>
  getModel('forecast', (artifact) => ({
    weekModel: GradientBoostingRegressor.load(artifact.weekModel),
    monthModel: GradientBoostingRegressor.load(artifact.monthModel),
  }));

const getRiskModel = () =>
  getModel('risk', (artifact) => ({
    rf: RandomForestClassifier.load(artifact.model),
    riskLevels: artifact.riskLevels,
  }));

const getTrendModel = () =>
  getModel('trend', (artifact) => ({
    classifier: GradientBoostingClassifier.load(artifact.model),
  }));

async function categorizeExpense({ description, amount }) {
  const { rf, vocabulary, categories } = getCategorizerModel();
  const vector = [...vectorize(description, vocabulary), Number(amount) || 0];
  const [{ label, confidence }] = predictWithConfidence(rf, [vector]);
  return { category: categories[label], confidence: Number(confidence.toFixed(3)) };
}

async function forecastSpending(userId) {
  const { weekModel, monthModel } = getForecastModel();
  const expenses = await Expense.find({ user: userId });
  const dailySeries = buildDailySeries(expenses, new Date());

  if (!dailySeries.length) {
    return { nextWeekTotal: 0, nextMonthTotal: 0, byCategory: {} };
  }

  const features = computeForecastFeatures(dailySeries);
  const nextWeekTotal = Math.max(0, weekModel.predict([features])[0]);
  const nextMonthTotal = Math.max(0, monthModel.predict([features])[0]);

  const last30 = dailySeries.slice(-30);
  const last30Total = last30.reduce((s, d) => s + d.total, 0);
  const byCategory = {};
  CATEGORIES.forEach((cat) => {
    const catTotal = last30.reduce((s, d) => s + (d.byCategory[cat] || 0), 0);
    const ratio = last30Total > 0 ? catTotal / last30Total : 0;
    byCategory[cat] = Number((nextMonthTotal * ratio).toFixed(2));
  });

  return {
    nextWeekTotal: Number(nextWeekTotal.toFixed(2)),
    nextMonthTotal: Number(nextMonthTotal.toFixed(2)),
    byCategory,
  };
}

async function scorePortfolioRisk(userId) {
  const { rf, riskLevels } = getRiskModel();
  const user = await User.findById(userId).select('portfolio');
  const portfolio = user?.portfolio || [];

  if (!portfolio.length) {
    return {
      riskLevel: null,
      confidence: 0,
      breakdown: { numHoldings: 0, herfindahl: 0, weightedVolatility: 0, maxWeight: 0 },
    };
  }

  const volatilityBySymbol = {};
  await Promise.all(
    portfolio.map(async (p) => {
      try {
        const history = await marketDataService.getDailyHistory(p.symbol);
        const vol = marketDataService.computeVolatility(history);
        if (vol != null) volatilityBySymbol[p.symbol] = vol;
      } catch (err) {
        // Alpha Vantage unavailable/rate-limited for this symbol — the
        // portfolio feature module falls back to a default volatility.
      }
    }),
  );

  const features = computePortfolioFeatures(portfolio, volatilityBySymbol);
  const [{ label, confidence }] = predictWithConfidence(rf, [features.vector]);

  return {
    riskLevel: riskLevels[label],
    confidence: Number(confidence.toFixed(3)),
    breakdown: {
      numHoldings: features.numHoldings,
      herfindahl: Number(features.herfindahl.toFixed(3)),
      weightedVolatility: Number(features.weightedVolatility.toFixed(4)),
      maxWeight: Number(features.maxWeight.toFixed(3)),
    },
  };
}

async function predictTrend(symbol) {
  const { classifier } = getTrendModel();
  const history = await marketDataService.getDailyHistory(symbol);
  const closes = history.map((h) => h.close);
  const features = computeFeatureVector(closes);
  const [probabilityUp] = classifier.predictProba([features]);

  return {
    symbol: symbol.toUpperCase(),
    direction: probabilityUp >= 0.5 ? 'up' : 'down',
    probability: Number((probabilityUp >= 0.5 ? probabilityUp : 1 - probabilityUp).toFixed(3)),
  };
}

module.exports = { categorizeExpense, forecastSpending, scorePortfolioRisk, predictTrend };
