const { DecisionTreeRegression } = require('ml-cart');

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

// Gradient boosting on top of ml-cart regression trees: each round fits a
// tree to the current residual (regressor) or gradient of the log-loss
// (classifier) and adds a learning-rate-scaled correction. This is the same
// boosted-trees idea XGBoost is built on, without XGBoost's specific
// engineering (histogram binning, regularization terms, sparsity handling).
class GradientBoostingRegressor {
  constructor({ nEstimators = 60, learningRate = 0.1, maxDepth = 3, minNumSamples = 3 } = {}) {
    this.nEstimators = nEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
    this.minNumSamples = minNumSamples;
    this.trees = [];
    this.initialValue = 0;
  }

  fit(X, y) {
    this.initialValue = y.reduce((a, b) => a + b, 0) / y.length;
    let predictions = new Array(y.length).fill(this.initialValue);
    this.trees = [];

    for (let i = 0; i < this.nEstimators; i++) {
      const residuals = y.map((yi, idx) => yi - predictions[idx]);
      const tree = new DecisionTreeRegression({
        maxDepth: this.maxDepth,
        minNumSamples: this.minNumSamples,
      });
      tree.train(X, residuals);
      const treePred = tree.predict(X);
      predictions = predictions.map((p, idx) => p + this.learningRate * treePred[idx]);
      this.trees.push(tree);
    }
    return this;
  }

  predict(X) {
    let predictions = new Array(X.length).fill(this.initialValue);
    for (const tree of this.trees) {
      const treePred = tree.predict(X);
      predictions = predictions.map((p, idx) => p + this.learningRate * treePred[idx]);
    }
    return predictions;
  }

  toJSON() {
    return {
      type: 'GradientBoostingRegressor',
      nEstimators: this.nEstimators,
      learningRate: this.learningRate,
      maxDepth: this.maxDepth,
      minNumSamples: this.minNumSamples,
      initialValue: this.initialValue,
      trees: this.trees.map((t) => t.toJSON()),
    };
  }

  static load(json) {
    const model = new GradientBoostingRegressor(json);
    model.initialValue = json.initialValue;
    model.trees = json.trees.map((t) => DecisionTreeRegression.load(t));
    return model;
  }
}

// Binary classifier variant: boosts log-odds using the residual between the
// true label (0/1) and the current predicted probability, à la standard GBM
// with log-loss.
class GradientBoostingClassifier {
  constructor({ nEstimators = 60, learningRate = 0.1, maxDepth = 3, minNumSamples = 3 } = {}) {
    this.nEstimators = nEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
    this.minNumSamples = minNumSamples;
    this.trees = [];
    this.initialLogOdds = 0;
  }

  fit(X, y) {
    const posRate = y.reduce((a, b) => a + b, 0) / y.length;
    const clipped = Math.min(Math.max(posRate, 1e-6), 1 - 1e-6);
    this.initialLogOdds = Math.log(clipped / (1 - clipped));
    let logOdds = new Array(y.length).fill(this.initialLogOdds);
    this.trees = [];

    for (let i = 0; i < this.nEstimators; i++) {
      const probs = logOdds.map(sigmoid);
      const gradients = y.map((yi, idx) => yi - probs[idx]);
      const tree = new DecisionTreeRegression({
        maxDepth: this.maxDepth,
        minNumSamples: this.minNumSamples,
      });
      tree.train(X, gradients);
      const treePred = tree.predict(X);
      logOdds = logOdds.map((lo, idx) => lo + this.learningRate * treePred[idx]);
      this.trees.push(tree);
    }
    return this;
  }

  predictProba(X) {
    let logOdds = new Array(X.length).fill(this.initialLogOdds);
    for (const tree of this.trees) {
      const treePred = tree.predict(X);
      logOdds = logOdds.map((lo, idx) => lo + this.learningRate * treePred[idx]);
    }
    return logOdds.map(sigmoid);
  }

  predict(X, threshold = 0.5) {
    return this.predictProba(X).map((p) => (p >= threshold ? 1 : 0));
  }

  toJSON() {
    return {
      type: 'GradientBoostingClassifier',
      nEstimators: this.nEstimators,
      learningRate: this.learningRate,
      maxDepth: this.maxDepth,
      minNumSamples: this.minNumSamples,
      initialLogOdds: this.initialLogOdds,
      trees: this.trees.map((t) => t.toJSON()),
    };
  }

  static load(json) {
    const model = new GradientBoostingClassifier(json);
    model.initialLogOdds = json.initialLogOdds;
    model.trees = json.trees.map((t) => DecisionTreeRegression.load(t));
    return model;
  }
}

module.exports = { GradientBoostingRegressor, GradientBoostingClassifier };
