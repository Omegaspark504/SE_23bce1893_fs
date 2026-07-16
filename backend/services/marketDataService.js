const axios = require('axios');

const BASE_URL = 'https://www.alphavantage.co/query';
const CACHE_TTL_MS = 5 * 60 * 1000; // respect the Alpha Vantage free-tier 5 req/min limit

const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  cache.set(key, { value, timestamp: Date.now() });
}

function getApiKey() {
  const apiKey = process.env.ALPHA_VANTAGE_KEY;
  if (!apiKey) {
    throw new Error('ALPHA_VANTAGE_KEY missing in environment');
  }
  return apiKey;
}

async function getQuote(symbol) {
  const q = symbol.toUpperCase();
  const cacheKey = `quote:${q}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(BASE_URL, {
    params: { function: 'GLOBAL_QUOTE', symbol: q, apikey: getApiKey() },
  });

  if (data.Note) throw new Error('Alpha Vantage rate limit reached. Please try again shortly.');
  if (data['Error Message']) throw new Error(`Alpha Vantage error: ${data['Error Message']}`);

  const quote = data['Global Quote'];
  if (!quote || !quote['05. price']) throw new Error(`No quote data available for ${q}`);

  const result = {
    symbol: q,
    price: Number(quote['05. price']),
    changePercent: Number(String(quote['10. change percent'] || '0%').replace('%', '')),
  };

  setCached(cacheKey, result);
  return result;
}

async function getDailyHistory(symbol) {
  const q = symbol.toUpperCase();
  const cacheKey = `history:${q}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(BASE_URL, {
    params: { function: 'TIME_SERIES_DAILY', symbol: q, outputsize: 'compact', apikey: getApiKey() },
  });

  if (data.Note) throw new Error('Alpha Vantage rate limit reached. Please try again shortly.');
  if (data['Error Message']) throw new Error(`Alpha Vantage error: ${data['Error Message']}`);

  const timeSeries = data['Time Series (Daily)'];
  if (!timeSeries) throw new Error(`No historical data available for ${q}`);

  const result = Object.entries(timeSeries)
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .map(([date, values]) => ({
      date,
      open: Number(values['1. open']),
      high: Number(values['2. high']),
      low: Number(values['3. low']),
      close: Number(values['4. close']),
      volume: Number(values['5. volume']),
    }));

  setCached(cacheKey, result);
  return result;
}

// dailyReturn std-dev over the given window, used as a volatility proxy for
// portfolio risk scoring.
function computeVolatility(history, period = 20) {
  const closes = history.map((h) => h.close).slice(-period - 1);
  if (closes.length < 2) return null;
  const returns = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

module.exports = { getQuote, getDailyHistory, computeVolatility };
