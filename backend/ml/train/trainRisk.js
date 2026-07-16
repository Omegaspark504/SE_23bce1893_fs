const { RandomForestClassifier } = require('ml-random-forest');
const { generatePortfolioSeed } = require('../seed/generatePortfolioSeed');
const { computePortfolioFeatures } = require('../features/portfolioFeatures');
const { saveArtifact } = require('../serialization');
const { mulberry32 } = require('../seed/rng');

const RISK_LEVELS = ['Low', 'Medium', 'High'];

function trainRisk() {
  const rng = mulberry32(55);
  const seedRows = generatePortfolioSeed({ count: 800, seed: 11 });

  const examples = seedRows.map((row) => {
    const features = computePortfolioFeatures(row.portfolio, row.volatilityBySymbol);
    return { vector: features.vector, label: RISK_LEVELS.indexOf(row.riskLevel) };
  });

  const shuffled = [...examples].sort(() => rng() - 0.5);
  const cut = Math.floor(shuffled.length * 0.8);
  const train = shuffled.slice(0, cut);
  const test = shuffled.slice(cut);

  const rf = new RandomForestClassifier({ nEstimators: 40, seed: 11, noOOB: true });
  rf.train(train.map((e) => e.vector), train.map((e) => e.label));

  const preds = rf.predict(test.map((e) => e.vector));
  const correct = preds.filter((p, idx) => p === test[idx].label).length;
  const accuracy = test.length ? correct / test.length : 0;

  saveArtifact('risk', {
    model: rf.toJSON(),
    riskLevels: RISK_LEVELS,
    trainedAt: new Date().toISOString(),
    metrics: { accuracy, testSize: test.length },
  });

  console.log(
    `[trainRisk] trained on ${train.length} portfolios, test accuracy=${(accuracy * 100).toFixed(1)}% (n=${test.length})`,
  );
}

module.exports = { trainRisk };

if (require.main === module) {
  try {
    trainRisk();
  } catch (err) {
    console.error('[trainRisk] failed:', err);
    process.exit(1);
  }
}
