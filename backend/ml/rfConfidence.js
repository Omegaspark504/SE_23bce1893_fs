// ml-random-forest's RandomForestClassifier only exposes hard-label
// predict(). To get a confidence score we re-derive the per-tree vote
// share ourselves using the forest's public `estimators` (one DecisionTree
// per round) and `indexes` (the feature-bagging column selection used for
// that tree), which stay populated whether the forest was just trained or
// restored via RandomForestClassifier.load().
function selectColumns(X, columnIndexes) {
  return X.map((row) => columnIndexes.map((idx) => row[idx]));
}

function predictWithConfidence(rf, X) {
  const voteCounts = X.map(() => new Map());

  for (let i = 0; i < rf.estimators.length; i++) {
    const Xsub = selectColumns(X, rf.indexes[i]);
    const preds = rf.estimators[i].predict(Xsub);
    preds.forEach((label, rowIdx) => {
      const votes = voteCounts[rowIdx];
      votes.set(label, (votes.get(label) || 0) + 1);
    });
  }

  return voteCounts.map((votes) => {
    let bestLabel = null;
    let bestCount = -1;
    let total = 0;
    for (const [label, count] of votes.entries()) {
      total += count;
      if (count > bestCount) {
        bestCount = count;
        bestLabel = label;
      }
    }
    return { label: bestLabel, confidence: total > 0 ? bestCount / total : 0 };
  });
}

module.exports = { predictWithConfidence };
