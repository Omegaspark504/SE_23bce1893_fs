const { CATEGORIES } = require('../categories');

const DAY_MS = 24 * 60 * 60 * 1000;

function toDayKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

// Builds an ascending array of { date, total, byCategory } for every day
// between the earliest expense and `asOfDate` (inclusive), filling gaps with
// zero-spend days so rolling windows/slopes are computed over real time,
// not just over transaction count.
function buildDailySeries(expenses, asOfDate) {
  if (!expenses.length) return [];

  const byDay = new Map();
  for (const exp of expenses) {
    const key = toDayKey(exp.date);
    const entry = byDay.get(key) || { total: 0, byCategory: {} };
    entry.total += exp.amount;
    entry.byCategory[exp.category] = (entry.byCategory[exp.category] || 0) + exp.amount;
    byDay.set(key, entry);
  }

  const dates = [...byDay.keys()].map((k) => new Date(k).getTime());
  const start = Math.min(...dates);
  const end = new Date(asOfDate).getTime();

  const series = [];
  for (let t = start; t <= end; t += DAY_MS) {
    const key = toDayKey(new Date(t));
    const entry = byDay.get(key) || { total: 0, byCategory: {} };
    series.push({ date: key, total: entry.total, byCategory: entry.byCategory });
  }
  return series;
}

function linearSlope(values) {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - xMean) * (y - yMean);
    den += (x - xMean) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

function sum(values) {
  return values.reduce((a, b) => a + b, 0);
}

// dailySeries: output of buildDailySeries, truncated to "up to today".
// Returns a fixed-length numeric feature vector for the forecast model.
function computeForecastFeatures(dailySeries) {
  const amounts = dailySeries.map((d) => d.total);
  const last7 = sum(amounts.slice(-7));
  const last14 = sum(amounts.slice(-14));
  const last30 = sum(amounts.slice(-30));
  const avgDaily = amounts.length ? sum(amounts) / amounts.length : 0;
  const slope14 = linearSlope(amounts.slice(-14));

  const lastEntry = dailySeries[dailySeries.length - 1];
  const lastDate = lastEntry ? new Date(lastEntry.date) : new Date();
  const dayOfWeek = lastDate.getDay();
  const month = lastDate.getMonth();

  const last30Entries = dailySeries.slice(-30);
  const categoryTotals = CATEGORIES.map((cat) =>
    sum(last30Entries.map((d) => d.byCategory[cat] || 0)),
  );
  const categoryRatios = categoryTotals.map((t) => (last30 > 0 ? t / last30 : 0));

  return [
    last7,
    last14,
    last30,
    avgDaily,
    slope14,
    dayOfWeek,
    month,
    dailySeries.length,
    ...categoryRatios,
  ];
}

module.exports = { buildDailySeries, computeForecastFeatures, linearSlope };
