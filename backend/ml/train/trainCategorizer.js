const { RandomForestClassifier } = require('ml-random-forest');
const { CATEGORIES } = require('../categories');
const { buildVocabulary, vectorize } = require('../features/textVectorizer');
const { generateExpenseSeed } = require('../seed/generateExpenseSeed');
const { loadPublicExpenseDataset } = require('../seed/datasetLoader');
const { saveArtifact } = require('../serialization');

function splitTrainTest(rows, testRatio = 0.2, seedRng) {
  const shuffled = [...rows].sort(() => seedRng() - 0.5);
  const cut = Math.floor(shuffled.length * (1 - testRatio));
  return { train: shuffled.slice(0, cut), test: shuffled.slice(cut) };
}

async function trainCategorizer() {
  const { mulberry32 } = require('../seed/rng');
  const rng = mulberry32(99);

  const syntheticRows = generateExpenseSeed({ count: 1200, seed: 42 });
  const datasetRows = await loadPublicExpenseDataset();
  const allRows = [...syntheticRows, ...datasetRows];

  // The merchant-name vocabulary here is naturally small (a few dozen
  // distinct tokens), so 60 is plenty and keeps tree-splitting fast.
  const vocabulary = buildVocabulary(
    allRows.map((r) => r.description),
    60,
  );

  const { train, test } = splitTrainTest(allRows, 0.2, rng);

  const toFeatureVector = (row) => [...vectorize(row.description, vocabulary), row.amount];

  const XTrain = train.map(toFeatureVector);
  const yTrain = train.map((r) => CATEGORIES.indexOf(r.category));
  const XTest = test.map(toFeatureVector);
  const yTest = test.map((r) => CATEGORIES.indexOf(r.category));

  const numFeatures = vocabulary.length + 1;
  const rf = new RandomForestClassifier({
    nEstimators: 30,
    seed: 42,
    noOOB: true,
    maxFeatures: Math.max(4, Math.round(Math.sqrt(numFeatures))),
  });
  rf.train(XTrain, yTrain);

  const predictions = rf.predict(XTest);
  const correct = predictions.filter((p, idx) => p === yTest[idx]).length;
  const accuracy = test.length ? correct / test.length : 0;

  saveArtifact('categorizer', {
    vocabulary,
    categories: CATEGORIES,
    model: rf.toJSON(),
    trainedAt: new Date().toISOString(),
    sourceCounts: { synthetic: syntheticRows.length, dataset: datasetRows.length },
    metrics: { accuracy, testSize: test.length },
  });

  console.log(
    `[trainCategorizer] trained on ${train.length} rows (synthetic=${syntheticRows.length}, dataset=${datasetRows.length}), ` +
      `test accuracy=${(accuracy * 100).toFixed(1)}% (n=${test.length})`,
  );
}

module.exports = { trainCategorizer };

if (require.main === module) {
  trainCategorizer().catch((err) => {
    console.error('[trainCategorizer] failed:', err);
    process.exit(1);
  });
}
