const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  categorizeExpense,
  forecastSpending,
  scorePortfolioRisk,
  predictTrend,
} = require('../controllers/mlController');

// POST: Suggest a category for an expense description (stateless, no auth needed)
router.post('/categorize', async (req, res) => {
  try {
    const { description, amount } = req.body;
    if (!description) {
      return res.status(400).json({ message: 'description is required' });
    }
    const result = await categorizeExpense({ description, amount });
    res.json(result);
  } catch (error) {
    console.error('ML_CATEGORIZE_ERROR:', error);
    res.status(500).json({ message: 'Unable to categorize expense' });
  }
});

// GET: Predicted next-week/next-month spending for the signed-in user
router.get('/forecast', authMiddleware, async (req, res) => {
  try {
    const result = await forecastSpending(req.user);
    res.json(result);
  } catch (error) {
    console.error('ML_FORECAST_ERROR:', error);
    res.status(500).json({ message: 'Unable to generate forecast' });
  }
});

// GET: Risk classification for the signed-in user's portfolio
router.get('/portfolio-risk', authMiddleware, async (req, res) => {
  try {
    const result = await scorePortfolioRisk(req.user);
    res.json(result);
  } catch (error) {
    console.error('ML_RISK_ERROR:', error);
    res.status(500).json({ message: 'Unable to score portfolio risk' });
  }
});

// GET: Next-day up/down prediction for a market symbol
router.get('/trend/:symbol', authMiddleware, async (req, res) => {
  try {
    const result = await predictTrend(req.params.symbol);
    res.json(result);
  } catch (error) {
    console.error('ML_TREND_ERROR:', error);
    res.status(500).json({ message: error.message || 'Unable to predict trend' });
  }
});

module.exports = router;
