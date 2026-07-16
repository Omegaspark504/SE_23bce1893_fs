const { GradientBoostingRegressor } = require('../gbm');
const { generateSyntheticUserSeries } = require('../seed/generateExpenseSeed');
const { computeForecastFeatures } = require('../features/expenseTimeSeries');
const { saveArtifact } = require('../serialization');
const { mulberry32 } = require('../seed/rng');

const MIN_HISTORY_DAYS = 30;
const HORIZON_WEEK = 7;
const HORIZON_MONTH = 30;

function buildDatedSeries(rawSeries) {
  const base = Date.UTC(2024, 0, 1);
  return rawSeries.map((entry, idx) => ({
    date: new Date(base + idx * 86400000).toISOString().slice(0, 10),
    total: entry.total,
    byCategory: entry.byCategory,
  }));
}

// Slides a window over a synthetic user's daily series: at each cut point,
// featurize everything up to `t` as "history so far" and label with the
// actual next-7/next-30-day totals that followed.
function buildExamples(datedSeries) {
  const examples = [];
  for (let t = MIN_HISTORY_DAYS; t <= datedSeries.length - HORIZON_MONTH; t++) {
    const history = datedSeries.slice(0, t);
    const features = computeForecastFeatures(history);
    const nextWeek = datedSeries.slice(t, t + HORIZON_WEEK).reduce((s, d) => s + d.total, 0);
    const nextMonth = datedSeries.slice(t, t + HORIZON_MONTH).reduce((s, d) => s + d.total, 0);
    examples.push({ features, nextWeek, nextMonth });
  }
  return examples;
}

function mae(preds, actuals) {
  return preds.reduce((s, p, idx) => s + Math.abs(p - actuals[idx]), 0) / preds.length;
}

function trainForecast() {
  const rng = mulberry32(123);
  // ml-cart's split search is roughly O(rows^2 * features) per tree, so the
  // sliding-window example count is kept modest (a few hundred) to keep
  // training fast; the synthetic series are already representative enough
  // for these feature counts.
  const userSeries = generateSyntheticUserSeries({ numUsers: 12, daysPerUser: 100, seed: 7 });
  const allExamples = userSeries.flatMap((series) => buildExamples(buildDatedSeries(series)));

  const shuffled = [...allExamples].sort(() => rng() - 0.5);
  const cut = Math.floor(shuffled.length * 0.8);
  const train = shuffled.slice(0, cut);
  const test = shuffled.slice(cut);

  const XTrain = train.map((e) => e.features);
  const XTest = test.map((e) => e.features);

  const weekModel = new GradientBoostingRegressor({ nEstimators: 40, learningRate: 0.15, maxDepth: 4 });
  weekModel.fit(XTrain, train.map((e) => e.nextWeek));

  const monthModel = new GradientBoostingRegressor({ nEstimators: 40, learningRate: 0.15, maxDepth: 4 });
  monthModel.fit(XTrain, train.map((e) => e.nextMonth));

  const weekMae = mae(weekModel.predict(XTest), test.map((e) => e.nextWeek));
  const monthMae = mae(monthModel.predict(XTest), test.map((e) => e.nextMonth));

  saveArtifact('forecast', {
    weekModel: weekModel.toJSON(),
    monthModel: monthModel.toJSON(),
    trainedAt: new Date().toISOString(),
    metrics: { weekMae, monthMae, testSize: test.length },
  });

  console.log(
    `[trainForecast] trained on ${train.length} examples, ` +
      `week MAE=$${weekMae.toFixed(2)}, month MAE=$${monthMae.toFixed(2)} (n=${test.length})`,
  );
}

module.exports = { trainForecast };

if (require.main === module) {
  try {
    trainForecast();
  } catch (err) {
    console.error('[trainForecast] failed:', err);
    process.exit(1);
  }
}
