const { GradientBoostingClassifier } = require('../gbm');
const { generatePriceSeed } = require('../seed/generatePriceSeed');
const { computeFeatureVector } = require('../features/technicalIndicators');
const { saveArtifact } = require('../serialization');
const { mulberry32 } = require('../seed/rng');

const MIN_HISTORY = 21;

function buildExamples(closes) {
  const examples = [];
  for (let t = MIN_HISTORY; t < closes.length - 1; t++) {
    const history = closes.slice(0, t + 1);
    const features = computeFeatureVector(history);
    const label = closes[t + 1] > closes[t] ? 1 : 0;
    examples.push({ features, label });
  }
  return examples;
}

function trainTrend() {
  const rng = mulberry32(77);
  // Kept modest for the same reason as trainForecast.js: ml-cart's split
  // search cost grows roughly quadratically with row count.
  const seriesList = generatePriceSeed({ numSeries: 12, days: 90 });
  const allExamples = seriesList.flatMap(buildExamples);

  const shuffled = [...allExamples].sort(() => rng() - 0.5);
  const cut = Math.floor(shuffled.length * 0.8);
  const train = shuffled.slice(0, cut);
  const test = shuffled.slice(cut);

  const model = new GradientBoostingClassifier({ nEstimators: 40, learningRate: 0.15, maxDepth: 3 });
  model.fit(
    train.map((e) => e.features),
    train.map((e) => e.label),
  );

  const preds = model.predict(test.map((e) => e.features));
  const correct = preds.filter((p, idx) => p === test[idx].label).length;
  const accuracy = test.length ? correct / test.length : 0;

  saveArtifact('trend', {
    model: model.toJSON(),
    trainedAt: new Date().toISOString(),
    metrics: { accuracy, testSize: test.length },
  });

  console.log(
    `[trainTrend] trained on ${train.length} examples, test accuracy=${(accuracy * 100).toFixed(1)}% (n=${test.length})`,
  );
}

module.exports = { trainTrend };

if (require.main === module) {
  try {
    trainTrend();
  } catch (err) {
    console.error('[trainTrend] failed:', err);
    process.exit(1);
  }
}
