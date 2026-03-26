const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/Users');

// GET: Fetch signed-in user's portfolio
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user).select('portfolio');
    return res.json(user?.portfolio || []);
  } catch (error) {
    console.error('PORTFOLIO_GET_ERROR:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// POST: Add/update stock to user's portfolio
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { symbol, companyName, shares, avgPrice, currentPrice } = req.body;

    if (!symbol || shares == null || avgPrice == null) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const normalizedSymbol = symbol.toUpperCase();

    const user = await User.findById(req.user);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.portfolio = user.portfolio || [];
    const existing = user.portfolio.find((item) => item.symbol === normalizedSymbol);

    if (existing) {
      // Update position (simple weighted avg update)
      const totalShares = existing.shares + Number(shares);
      const totalCost = existing.shares * existing.avgPrice + Number(shares) * Number(avgPrice);

      existing.shares = totalShares;
      existing.avgPrice = totalCost / totalShares;
      existing.currentPrice = Number(currentPrice || existing.currentPrice);
      existing.companyName = companyName || existing.companyName;
    } else {
      user.portfolio.push({
        symbol: normalizedSymbol,
        companyName: companyName || normalizedSymbol,
        shares: Number(shares),
        avgPrice: Number(avgPrice),
        currentPrice: Number(currentPrice || 0),
      });
    }

    await user.save();

    res.json(user.portfolio);
  } catch (error) {
    console.error('PORTFOLIO_SAVE_ERROR:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
