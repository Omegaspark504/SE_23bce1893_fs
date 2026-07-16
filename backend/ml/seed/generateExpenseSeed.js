const { mulberry32 } = require('./rng');

const CATEGORY_TEMPLATES = {
  Groceries: { merchants: ['Whole Foods', "Trader Joe's", 'Safeway', 'Kroger', 'Costco', 'Aldi'], min: 15, max: 220 },
  Transport: { merchants: ['Uber', 'Lyft', 'Shell Gas', 'Chevron', 'Metro Card', 'Parking Garage'], min: 5, max: 90 },
  Housing: { merchants: ['Rent Payment', 'Mortgage Payment', 'HOA Fees', 'Home Insurance', 'Property Tax'], min: 400, max: 2500 },
  Entertainment: { merchants: ['Netflix', 'Spotify', 'AMC Theatres', 'Steam', 'Concert Tickets', 'Bowling Alley'], min: 8, max: 150 },
  Utilities: { merchants: ['Electric Bill', 'Water Bill', 'Internet Bill', 'Gas Bill', 'Phone Bill'], min: 30, max: 250 },
  Other: { merchants: ['Amazon Purchase', 'Pharmacy', 'Gift Shop', 'Miscellaneous', 'ATM Withdrawal'], min: 5, max: 200 },
};

// Synthetic (description, amount, category, date) rows for training the
// expense auto-categorizer.
function generateExpenseSeed({ count = 4000, seed = 42 } = {}) {
  const rng = mulberry32(seed);
  const categories = Object.keys(CATEGORY_TEMPLATES);
  const rows = [];

  for (let i = 0; i < count; i++) {
    const category = categories[Math.floor(rng() * categories.length)];
    const tmpl = CATEGORY_TEMPLATES[category];
    const merchant = tmpl.merchants[Math.floor(rng() * tmpl.merchants.length)];
    const amount = Number((tmpl.min + rng() * (tmpl.max - tmpl.min)).toFixed(2));
    const daysAgo = Math.floor(rng() * 365);
    const date = new Date(Date.now() - daysAgo * 86400000).toISOString();
    rows.push({ description: merchant, amount, category, date });
  }
  return rows;
}

// Longer per-synthetic-user daily spending series for the forecast model:
// baseline level + weekly seasonality (weekend boost) + slow trend + noise.
function generateSyntheticUserSeries({ numUsers = 80, daysPerUser = 240, seed = 7 } = {}) {
  const rng = mulberry32(seed);
  const users = [];

  for (let u = 0; u < numUsers; u++) {
    const baseDaily = 20 + rng() * 80;
    const trend = (rng() - 0.5) * 0.05;
    const categories = Object.keys(CATEGORY_TEMPLATES);
    const categoryWeights = categories.map(() => rng());
    const weightSum = categoryWeights.reduce((a, b) => a + b, 0);
    const normalizedWeights = categoryWeights.map((w) => w / weightSum);

    let level = baseDaily;
    const series = [];
    for (let d = 0; d < daysPerUser; d++) {
      const dayOfWeek = d % 7;
      const weekendBoost = dayOfWeek === 5 || dayOfWeek === 6 ? 1.3 : 1.0;
      const noise = 1 + (rng() - 0.5) * 0.6;
      level = Math.max(5, level * (1 + trend / daysPerUser));
      const total = Math.max(0, level * weekendBoost * noise);

      const byCategory = {};
      categories.forEach((cat, idx) => {
        byCategory[cat] = total * normalizedWeights[idx];
      });

      series.push({ total, byCategory });
    }
    users.push(series);
  }
  return users;
}

module.exports = { CATEGORY_TEMPLATES, generateExpenseSeed, generateSyntheticUserSeries };
