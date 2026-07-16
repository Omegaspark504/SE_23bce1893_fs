const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const marketDataService = require('../services/marketDataService');

// GET: Current quote for a symbol (proxies Alpha Vantage server-side so the
// API key never reaches the browser)
router.get('/quote/:symbol', authMiddleware, async (req, res) => {
  try {
    const quote = await marketDataService.getQuote(req.params.symbol);
    res.json(quote);
  } catch (error) {
    console.error('MARKET_QUOTE_ERROR:', error);
    res.status(500).json({ message: error.message || 'Unable to fetch quote' });
  }
});

// GET: Daily OHLCV history for a symbol (last ~100 trading days)
router.get('/history/:symbol', authMiddleware, async (req, res) => {
  try {
    const history = await marketDataService.getDailyHistory(req.params.symbol);
    res.json(history);
  } catch (error) {
    console.error('MARKET_HISTORY_ERROR:', error);
    res.status(500).json({ message: error.message || 'Unable to fetch history' });
  }
});

module.exports = router;
